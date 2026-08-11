import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const listByOrgId = query({
  args: { orgId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("bookings")
      .withIndex("by_orgId", (q) => q.eq("orgId", args.orgId))
      .order("desc")
      .collect();
  },
});

/**
 * Customer Query: Fetch all bookings for the currently signed-in user across any business.
 * Looks up by Clerk userId (identity.subject) or customerEmail (identity.email).
 * Enriches each booking record with business name & slug.
 */
export const listMyBookings = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return [];
    }

    const userId = identity.subject;
    const email = identity.email;

    // Fetch by userId index
    const bookingsByUserId = await ctx.db
      .query("bookings")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .collect();

    // Fetch by email index if email is present
    let bookingsByEmail: any[] = [];
    if (email) {
      bookingsByEmail = await ctx.db
        .query("bookings")
        .withIndex("by_customerEmail", (q) => q.eq("customerEmail", email))
        .collect();
    }

    // Merge and deduplicate by _id
    const map = new Map<string, any>();
    for (const b of [...bookingsByUserId, ...bookingsByEmail]) {
      map.set(b._id, b);
    }

    const allMyBookings = Array.from(map.values()).sort(
      (a, b) => b.createdAt - a.createdAt
    );

    // Enrich with Organization details
    const enriched = await Promise.all(
      allMyBookings.map(async (booking) => {
        const org = await ctx.db
          .query("organizations")
          .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", booking.orgId))
          .unique();

        // Get service price if available
        const service = await ctx.db.get(booking.serviceId);

        return {
          ...booking,
          orgName: org?.name ?? "Business",
          orgSlug: org?.slug ?? "",
          orgType: org?.type ?? "other",
          orgPhone: org?.phone ?? "",
          orgAddress: org?.address ?? "",
          servicePrice: (service as any)?.price ?? 0,
          serviceDuration: (service as any)?.durationMinutes ?? 30,
        };
      })
    );

    return enriched;
  },
});

export const createBooking = mutation({
  args: {
    orgId: v.string(),
    userId: v.optional(v.string()),
    serviceId: v.id("services"),
    customerName: v.string(),
    customerEmail: v.string(),
    customerPhone: v.string(),
    date: v.string(), // "YYYY-MM-DD"
    startTime: v.string(), // "10:00"
    notes: v.optional(v.string()),
    bookedVia: v.union(v.literal("web"), v.literal("ai_voice")),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", args.orgId))
      .unique();

    if (!org) {
      throw new Error("Organization not found");
    }

    // Gate AI Voice Agent bookings to Pro plan only
    if (args.bookedVia === "ai_voice" && org.subscriptionTier !== "pro") {
      throw new Error("AI Voice Agent booking is only available on the Pro Plan.");
    }

    const service = await ctx.db.get(args.serviceId);
    if (!service) {
      throw new Error("Service not found");
    }

    // Calculate end time
    const [h, m] = args.startTime.split(":").map(Number);
    const startMinutes = h * 60 + m;
    const endMinutes = startMinutes + service.durationMinutes;
    const endH = Math.floor(endMinutes / 60).toString().padStart(2, "0");
    const endM = (endMinutes % 60).toString().padStart(2, "0");
    const endTime = `${endH}:${endM}`;

    // Verify slot is still available
    const existing = await ctx.db
      .query("bookings")
      .withIndex("by_orgId_date", (q) =>
        q.eq("orgId", args.orgId).eq("date", args.date)
      )
      .filter((q) => q.eq(q.field("status"), "confirmed"))
      .collect();

    const isOverlapping = existing.some((b) => {
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime);
      return startMinutes < bEnd && endMinutes > bStart;
    });

    if (isOverlapping) {
      throw new Error("Selected time slot is no longer available.");
    }

    // Get current user identity if signed in
    const identity = await ctx.auth.getUserIdentity();
    const effectiveUserId = identity?.subject ?? args.userId;

    return await ctx.db.insert("bookings", {
      orgId: args.orgId,
      userId: effectiveUserId,
      serviceId: args.serviceId,
      serviceName: service.name,
      customerName: args.customerName,
      customerEmail: args.customerEmail,
      customerPhone: args.customerPhone,
      date: args.date,
      startTime: args.startTime,
      endTime: endTime,
      notes: args.notes,
      status: "confirmed",
      bookedVia: args.bookedVia,
      createdAt: Date.now(),
    });
  },
});

export const cancelBooking = mutation({
  args: { bookingId: v.id("bookings") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    const booking = await ctx.db.get(args.bookingId);
    if (!booking) throw new Error("Booking not found");

    // Allow cancellation if user is the customer OR if user belongs to org
    const isCustomer =
      booking.userId === identity.subject ||
      booking.customerEmail === identity.email;
    const isOrgMember = identity.orgId === booking.orgId;

    if (!isCustomer && !isOrgMember) {
      throw new Error("Forbidden: You cannot cancel this booking.");
    }

    await ctx.db.patch(args.bookingId, {
      status: "cancelled",
    });
  },
});

function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}
