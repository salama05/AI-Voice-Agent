import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// ─── Queries ───────────────────────────────────────────────────────────────────

/** Dashboard: all services (including inactive) for the org owner */
export const listByOrgId = query({
  args: { orgId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("services")
      .withIndex("by_orgId", (q) => q.eq("orgId", args.orgId))
      .collect();
  },
});

/** Public booking page: only active services */
export const listPublicByOrgId = query({
  args: { orgId: v.string() },
  handler: async (ctx, args) => {
    const all = await ctx.db
      .query("services")
      .withIndex("by_orgId", (q) => q.eq("orgId", args.orgId))
      .collect();
    return all.filter((s) => s.active);
  },
});

// ─── Mutations ─────────────────────────────────────────────────────────────────

export const createService = mutation({
  args: {
    orgId: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    durationMinutes: v.number(),
    price: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    // Enforce org membership if present in JWT token
    if (identity.orgId && identity.orgId !== args.orgId) {
      throw new Error("Forbidden: You can only add services to your own organization.");
    }

    return await ctx.db.insert("services", {
      orgId: args.orgId,
      name: args.name,
      description: args.description,
      durationMinutes: args.durationMinutes,
      price: args.price,
      active: true,
    });
  },
});

export const updateService = mutation({
  args: {
    serviceId: v.id("services"),
    name: v.string(),
    description: v.optional(v.string()),
    durationMinutes: v.number(),
    price: v.number(),
    active: v.boolean(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    const service = await ctx.db.get(args.serviceId);
    if (!service) throw new Error("Service not found");
    if (identity.orgId && identity.orgId !== service.orgId) throw new Error("Forbidden");

    await ctx.db.patch(args.serviceId, {
      name: args.name,
      description: args.description,
      durationMinutes: args.durationMinutes,
      price: args.price,
      active: args.active,
    });
  },
});

export const deleteService = mutation({
  args: { serviceId: v.id("services") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    const service = await ctx.db.get(args.serviceId);
    if (!service) throw new Error("Service not found");
    if (identity.orgId && identity.orgId !== service.orgId) throw new Error("Forbidden");

    await ctx.db.delete(args.serviceId);
  },
});
