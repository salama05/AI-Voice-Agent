import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Organizations synchronized from Clerk or initialized on business setup
  organizations: defineTable({
    clerkOrgId: v.string(), // Clerk Organization ID (e.g. org_2x...)
    name: v.string(),
    slug: v.string(), // Unique public handle for booking page URL (e.g. /b/my-salon)
    type: v.string(), // e.g., "salon", "dentist", "tech", "clinic"
    description: v.optional(v.string()),
    address: v.optional(v.string()),
    phone: v.optional(v.string()),
    timezone: v.optional(v.string()),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
    subscriptionTier: v.union(v.literal("free"), v.literal("pro")),
    updatedAt: v.number(),
  })
    .index("by_clerkOrgId", ["clerkOrgId"])
    .index("by_slug", ["slug"]),

  // Services offered by an organization
  services: defineTable({
    orgId: v.string(), // Clerk org ID
    name: v.string(),
    description: v.optional(v.string()),
    durationMinutes: v.number(), // duration of service in minutes
    price: v.number(), // price in USD or local currency
    active: v.boolean(),
  }).index("by_orgId", ["orgId"]),

  // Weekly availability schedules for an organization
  availability: defineTable({
    orgId: v.string(),
    dayOfWeek: v.number(), // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    startTime: v.string(), // "09:00" in 24h format
    endTime: v.string(), // "17:00" in 24h format
    isClosed: v.boolean(),
    slotDurationMinutes: v.number(), // e.g. 30 mins
  }).index("by_orgId_day", ["orgId", "dayOfWeek"]),

  // Bookings / Appointments
  bookings: defineTable({
    orgId: v.string(), // Clerk org ID
    userId: v.optional(v.string()), // Optional Clerk User ID (for logged-in customer)
    serviceId: v.id("services"),
    serviceName: v.string(),
    customerName: v.string(),
    customerEmail: v.string(),
    customerPhone: v.string(),
    date: v.string(), // "YYYY-MM-DD"
    startTime: v.string(), // "10:00"
    endTime: v.string(), // "10:30"
    notes: v.optional(v.string()),
    status: v.union(v.literal("confirmed"), v.literal("cancelled")),
    bookedVia: v.union(v.literal("web"), v.literal("ai_voice")),
    createdAt: v.number(),
  })
    .index("by_orgId_date", ["orgId", "date"])
    .index("by_orgId", ["orgId"])
    .index("by_userId", ["userId"])
    .index("by_customerEmail", ["customerEmail"]),
});
