import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// ─── Availability Queries ──────────────────────────────────────────────────────

export const getByOrgId = query({
  args: { orgId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("availability")
      .withIndex("by_orgId_day", (q) => q.eq("orgId", args.orgId))
      .collect();
  },
});

// ─── Mutations ─────────────────────────────────────────────────────────────────

export const setWeeklyAvailability = mutation({
  args: {
    orgId: v.string(),
    schedules: v.array(
      v.object({
        dayOfWeek: v.number(),
        startTime: v.string(),
        endTime: v.string(),
        isClosed: v.boolean(),
        slotDurationMinutes: v.number(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    // Enforce org membership if present in JWT token
    if (identity.orgId && identity.orgId !== args.orgId) {
      throw new Error("Forbidden: You can only update your own organization's schedule.");
    }

    // Delete existing schedules
    const existing = await ctx.db
      .query("availability")
      .withIndex("by_orgId_day", (q) => q.eq("orgId", args.orgId))
      .collect();

    for (const item of existing) {
      await ctx.db.delete(item._id);
    }

    // Insert all 7 days
    for (const schedule of args.schedules) {
      await ctx.db.insert("availability", {
        orgId: args.orgId,
        dayOfWeek: schedule.dayOfWeek,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        isClosed: schedule.isClosed,
        slotDurationMinutes: schedule.slotDurationMinutes,
      });
    }
  },
});

// ─── Slot Calculation ──────────────────────────────────────────────────────────

export const getAvailableSlots = query({
  args: {
    orgId: v.string(),
    serviceId: v.id("services"),
    date: v.string(), // "YYYY-MM-DD"
  },
  handler: async (ctx, args) => {
    const service = await ctx.db.get(args.serviceId);
    if (!service) return [];

    // ✅ FIX: Parse day of week directly from date string to avoid UTC/local timezone bugs.
    // "YYYY-MM-DD" → split into parts → use Date.UTC to get correct weekday in UTC.
    const [year, month, day] = args.date.split("-").map(Number);
    // Day of week in UTC (0=Sunday, …, 6=Saturday)
    const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();

    // Fetch availability config for this day
    const availability = await ctx.db
      .query("availability")
      .withIndex("by_orgId_day", (q) =>
        q.eq("orgId", args.orgId).eq("dayOfWeek", dayOfWeek)
      )
      .first();

    if (!availability || availability.isClosed) {
      return [];
    }

    // Fetch confirmed bookings for this org & date
    const existingBookings = await ctx.db
      .query("bookings")
      .withIndex("by_orgId_date", (q) =>
        q.eq("orgId", args.orgId).eq("date", args.date)
      )
      .filter((q) => q.eq(q.field("status"), "confirmed"))
      .collect();

    const bookedRanges = existingBookings.map((b) => ({
      start: timeToMinutes(b.startTime),
      end: timeToMinutes(b.endTime),
    }));

    // Use availability slot duration (not service duration — they may differ)
    const slotDuration =
      availability.slotDurationMinutes || service.durationMinutes || 30;
    const startMinutes = timeToMinutes(availability.startTime);
    const endMinutes = timeToMinutes(availability.endTime);

    // Validate time range
    if (startMinutes >= endMinutes) return [];

    const availableSlots: { startTime: string; endTime: string }[] = [];

    for (
      let current = startMinutes;
      current + slotDuration <= endMinutes;
      current += slotDuration
    ) {
      const slotEnd = current + slotDuration;

      // Check for overlap with any confirmed booking
      const overlaps = bookedRanges.some(
        (b) => current < b.end && slotEnd > b.start
      );

      if (!overlaps) {
        availableSlots.push({
          startTime: minutesToTime(current),
          endTime: minutesToTime(slotEnd),
        });
      }
    }

    return availableSlots;
  },
});

// ─── Helpers ───────────────────────────────────────────────────────────────────

function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60).toString().padStart(2, "0");
  const m = (minutes % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}
