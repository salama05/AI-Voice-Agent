import { v } from "convex/values";
import { action } from "./_generated/server";
import { api } from "./_generated/api";
import { GoogleGenAI } from "@google/genai";

// ─── AI Voice Booking Response ─────────────────────────────────────────────────
// Generates a conversational AI reply for the voice booking assistant.
// Parses multi-turn conversation and extracts booking details for Convex DB sync.

export const generateVoiceBookingResponse = action({
  args: {
    orgId: v.string(),
    userPrompt: v.string(),
    selectedServiceId: v.optional(v.id("services")),
    selectedDate: v.optional(v.string()),
    // Pass conversation history for multi-turn context
    conversationHistory: v.optional(
      v.array(
        v.object({
          role: v.union(v.literal("user"), v.literal("model")),
          text: v.string(),
        })
      )
    ),
  },
  handler: async (
    ctx,
    args
  ): Promise<{
    aiReply: string;
    orgName: string;
    extractedBooking?: {
      serviceId?: string;
      date?: string;
      startTime?: string;
      customerName?: string;
      customerEmail?: string;
      customerPhone?: string;
      isReadyToBook?: boolean;
    };
  }> => {
    // Load org & validate Pro plan
    const org: any = await ctx.runQuery(api.organizations.getByClerkOrgId, {
      clerkOrgId: args.orgId,
    });

    if (!org) throw new Error("Organization not found.");

    if (org.subscriptionTier !== "pro") {
      throw new Error(
        "AI Voice Agent booking is a Pro Plan feature. Please upgrade to access it."
      );
    }

    // Load active services
    const services: any[] = await ctx.runQuery(
      api.services.listPublicByOrgId,
      { orgId: args.orgId }
    );

    // Load available slots if date+service are provided (real-time slot check)
    let slotsContext = "";
    if (args.selectedServiceId && args.selectedDate) {
      const slots: any[] = await ctx.runQuery(
        api.availability.getAvailableSlots,
        {
          orgId: args.orgId,
          serviceId: args.selectedServiceId,
          date: args.selectedDate,
        }
      );
      if (slots.length > 0) {
        slotsContext = `\nAvailable time slots for ${args.selectedDate}: ${slots
          .map((s: any) => s.startTime)
          .join(", ")}`;
      } else {
        slotsContext = `\nNo slots available for ${args.selectedDate}. Please suggest another date.`;
      }
    }

    // Validate API key
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is not set. Add it to Convex environment variables in the dashboard."
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    // Format services for system prompt
    const servicesText =
      services.length > 0
        ? services
            .map(
              (s: any) =>
                `• ${s.name} — ${s.durationMinutes} min, $${s.price} (ID: ${s._id})`
            )
            .join("\n")
        : "No active services available.";

    const systemPrompt = `You are a warm, professional AI Voice Booking Assistant for "${org.name}" (${org.type}).

Business Details:
- Description: ${org.description ?? "N/A"}
- Phone: ${org.phone ?? "N/A"}
- Address: ${org.address ?? "N/A"}

Available Services:
${servicesText}
${slotsContext}

Your job:
1. Help the customer choose a service from the list above.
2. Help them pick an available date (YYYY-MM-DD) and time slot (HH:MM).
3. Collect their full name, phone number, and email address.
4. Confirm all details before finalizing.
5. Keep spoken responses concise (2-3 sentences max) — this is a voice interface.
6. Always speak in a friendly, professional tone.
7. If a customer picks a time that isn't listed, politely redirect them to available slots.

IMPORTANT: At the END of your reply, if you extract any details from the user's speech, append a JSON block on a new line in this exact format:
\`\`\`json
{
  "serviceId": "<ID if matched or null>",
  "date": "YYYY-MM-DD or null",
  "startTime": "HH:MM or null",
  "customerName": "Name or null",
  "customerEmail": "Email or null",
  "customerPhone": "Phone or null",
  "isReadyToBook": true/false
}
\`\`\`
Set "isReadyToBook": true ONLY when all 5 details (serviceId, date, startTime, customerName, customerPhone) are confirmed and user agrees to book.`;

    // Build multi-turn conversation history
    const history = (args.conversationHistory ?? []).map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    }));

    // Add system context to first message if no history
    const contents =
      history.length === 0
        ? [
            {
              role: "user" as const,
              parts: [
                {
                  text: `${systemPrompt}\n\nCustomer says: "${args.userPrompt}"`,
                },
              ],
            },
          ]
        : [
            ...history,
            {
              role: "user" as const,
              parts: [{ text: args.userPrompt }],
            },
          ];

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents,
        config: {
          systemInstruction: history.length > 0 ? systemPrompt : undefined,
          temperature: 0.7,
          maxOutputTokens: 500,
        },
      });

      const rawText = response.text?.trim() || "";

      // Parse JSON block from response if present
      let aiReply = rawText;
      let extractedBooking: any = undefined;

      const jsonMatch = rawText.match(/```json\s*([\s\S]*?)\s*```/);
      if (jsonMatch) {
        try {
          extractedBooking = JSON.parse(jsonMatch[1]);
          // Strip the JSON block from the spoken response
          aiReply = rawText.replace(/```json\s*[\s\S]*?\s*```/, "").trim();
        } catch (e) {
          console.warn("[Gemini JSON Parse Warning]:", e);
        }
      }

      if (!aiReply) {
        aiReply = "I'm sorry, I couldn't process that. Could you please repeat?";
      }

      return {
        aiReply,
        orgName: org.name,
        extractedBooking,
      };
    } catch (err: any) {
      console.error("[Gemini AI Voice Error]:", err);
      throw new Error(
        "AI assistant is temporarily unavailable. Please try the web booking form instead."
      );
    }
  },
});
