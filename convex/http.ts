import { httpRouter } from "convex/server";
import { internal } from "./_generated/api";
import { httpAction } from "./_generated/server";
import { Webhook } from "svix";

const http = httpRouter();

// ─── Stripe Webhook ────────────────────────────────────────────────────────────
// Stripe sends events to this endpoint. We verify signature and update DB.
http.route({
  path: "/stripe/webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!stripeWebhookSecret) {
      console.error("[Stripe Webhook] STRIPE_WEBHOOK_SECRET is not configured.");
      return new Response("Webhook secret unconfigured", { status: 500 });
    }

    const signature = req.headers.get("stripe-signature");
    if (!signature) {
      return new Response("Missing stripe-signature header", { status: 400 });
    }

    const payload = await req.text();

    // Verify Stripe signature using HMAC-SHA256
    // (Stripe uses its own format; we verify using the Stripe timestamp + payload)
    let event: any;
    try {
      event = await verifyStripeWebhook(payload, signature, stripeWebhookSecret);
    } catch (err) {
      console.error("[Stripe Webhook] Signature verification failed:", err);
      return new Response("Invalid signature", { status: 400 });
    }

    const data = event.data?.object;

    switch (event.type) {
      case "checkout.session.completed": {
        const clerkOrgId = data?.metadata?.clerkOrgId ?? data?.subscription_data?.metadata?.clerkOrgId;
        const customerId = data?.customer as string | undefined;
        const subscriptionId = data?.subscription as string | undefined;

        if (clerkOrgId) {
          await ctx.runMutation(internal.organizations.updateSubscriptionTier, {
            clerkOrgId,
            tier: "pro",
            stripeCustomerId: customerId,
            stripeSubscriptionId: subscriptionId,
          });
          console.log(`[Stripe] ✅ Upgraded org ${clerkOrgId} to Pro`);
        }
        break;
      }

      case "customer.subscription.updated": {
        const subMetaOrgId = data?.metadata?.clerkOrgId;
        const status = data?.status;
        const isActive = status === "active" || status === "trialing";

        if (subMetaOrgId) {
          await ctx.runMutation(internal.organizations.updateSubscriptionTier, {
            clerkOrgId: subMetaOrgId,
            tier: isActive ? "pro" : "free",
            stripeCustomerId: data?.customer,
            stripeSubscriptionId: data?.id,
          });
          console.log(`[Stripe] Updated subscription for org ${subMetaOrgId}: ${status}`);
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subMetaOrgId = data?.metadata?.clerkOrgId;
        if (subMetaOrgId) {
          await ctx.runMutation(internal.organizations.updateSubscriptionTier, {
            clerkOrgId: subMetaOrgId,
            tier: "free",
            stripeCustomerId: data?.customer,
            stripeSubscriptionId: data?.id,
          });
          console.log(`[Stripe] ⬇️ Downgraded org ${subMetaOrgId} to Free (subscription cancelled)`);
        }
        break;
      }

      default:
        console.log(`[Stripe] Unhandled event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

// ─── Clerk Webhook ─────────────────────────────────────────────────────────────
// Clerk sends organization and user events to this endpoint.
http.route({
  path: "/clerk/webhook",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const svixId = req.headers.get("svix-id");
    const svixTimestamp = req.headers.get("svix-timestamp");
    const svixSignature = req.headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return new Response("Missing Svix headers", { status: 400 });
    }

    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error("[Clerk Webhook] CLERK_WEBHOOK_SECRET is not configured.");
      return new Response("Webhook secret unconfigured", { status: 500 });
    }

    const payload = await req.text();
    const wh = new Webhook(webhookSecret);

    let event: any;
    try {
      event = wh.verify(payload, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      });
    } catch (err) {
      console.error("[Clerk Webhook] Svix verification failed:", err);
      return new Response("Invalid signature", { status: 400 });
    }

    const { type, data } = event;

    switch (type) {
      case "organization.created":
      case "organization.updated": {
        const clerkOrgId = data?.id as string;
        const name = data?.name as string;
        // Use slug from Clerk, fall back to name-based slug
        const slug: string = (data?.slug as string) ||
          name.toLowerCase().replace(/[^a-z0-9]/g, "-");

        if (clerkOrgId && name) {
          await ctx.runMutation(internal.organizations.syncFromClerkWebhook, {
            clerkOrgId,
            name,
            slug,
          });
          console.log(`[Clerk] ✅ Synced organization: ${name} (${clerkOrgId})`);
        }
        break;
      }

      case "organization.deleted": {
        // We intentionally keep org data for audit purposes.
        console.log(`[Clerk] Organization deleted: ${data?.id}. Data retained in DB.`);
        break;
      }

      default:
        console.log(`[Clerk] Unhandled event: ${type}`);
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }),
});

export default http;

// ─── Helpers ───────────────────────────────────────────────────────────────────

/**
 * Verify Stripe webhook signature using HMAC-SHA256.
 * Stripe signature format: t=timestamp,v1=signature
 */
async function verifyStripeWebhook(
  payload: string,
  signature: string,
  secret: string
): Promise<any> {
  const parts = signature.split(",");
  const tPart = parts.find((p) => p.startsWith("t="));
  const v1Part = parts.find((p) => p.startsWith("v1="));

  if (!tPart || !v1Part) throw new Error("Invalid stripe-signature format");

  const timestamp = tPart.slice(2);
  const receivedSig = v1Part.slice(3);
  const signedPayload = `${timestamp}.${payload}`;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signatureBytes = await crypto.subtle.sign(
    "HMAC",
    key,
    enc.encode(signedPayload)
  );

  const computedSig = Array.from(new Uint8Array(signatureBytes))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  if (computedSig !== receivedSig) {
    throw new Error("Stripe signature mismatch");
  }

  return JSON.parse(payload);
}
