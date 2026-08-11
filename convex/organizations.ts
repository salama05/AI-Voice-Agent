import { v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";

// ─── Public Queries ────────────────────────────────────────────────────────────

export const getByClerkOrgId = query({
  args: { clerkOrgId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .unique();
  },
});

export const getPublicBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!org) return null;

    // Return only public-safe fields
    return {
      _id: org._id,
      clerkOrgId: org.clerkOrgId,
      name: org.name,
      slug: org.slug,
      type: org.type,
      description: org.description,
      address: org.address,
      phone: org.phone,
      timezone: org.timezone,
      subscriptionTier: org.subscriptionTier,
    };
  },
});

/**
 * Marketplace query: returns all organizations that have at least one active service.
 * Used on the landing page to show bookable businesses.
 */
export const listAllPublic = query({
  args: {},
  handler: async (ctx) => {
    const allOrgs = await ctx.db.query("organizations").collect();

    const results = await Promise.all(
      allOrgs.map(async (org) => {
        // Only include orgs with at least one active service
        const services = await ctx.db
          .query("services")
          .withIndex("by_orgId", (q) => q.eq("orgId", org.clerkOrgId))
          .filter((q) => q.eq(q.field("active"), true))
          .collect();

        if (services.length === 0) return null;

        return {
          _id: org._id,
          name: org.name,
          slug: org.slug,
          type: org.type,
          description: org.description,
          subscriptionTier: org.subscriptionTier,
          serviceCount: services.length,
          // Cheapest service price for display
          startingPrice: Math.min(...services.map((s) => s.price)),
        };
      })
    );

    // Filter out nulls (orgs with no services)
    return results.filter(Boolean);
  },
});



// ─── Authenticated Mutations ───────────────────────────────────────────────────

export const upsertOrganization = mutation({
  args: {
    clerkOrgId: v.string(),
    name: v.string(),
    slug: v.string(),
    type: v.string(),
    description: v.optional(v.string()),
    address: v.optional(v.string()),
    phone: v.optional(v.string()),
    timezone: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Unauthenticated");

    // Enforce: if orgId is present in JWT identity, verify match
    if (identity.orgId && identity.orgId !== args.clerkOrgId) {
      throw new Error(
        "Forbidden: You can only configure your own organization."
      );
    }

    const normalizedSlug = args.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-");

    // Enforce slug uniqueness across orgs
    const slugCheck = await ctx.db
      .query("organizations")
      .withIndex("by_slug", (q) => q.eq("slug", normalizedSlug))
      .unique();

    if (slugCheck && slugCheck.clerkOrgId !== args.clerkOrgId) {
      throw new Error("This URL handle is already taken. Please choose another.");
    }

    const existing = await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        slug: normalizedSlug,
        type: args.type,
        description: args.description,
        address: args.address,
        phone: args.phone,
        timezone: args.timezone,
        updatedAt: Date.now(),
      });
      return existing._id;
    } else {
      return await ctx.db.insert("organizations", {
        clerkOrgId: args.clerkOrgId,
        name: args.name,
        slug: normalizedSlug,
        type: args.type,
        description: args.description,
        address: args.address,
        phone: args.phone,
        timezone: args.timezone,
        subscriptionTier: "free",
        updatedAt: Date.now(),
      });
    }
  },
});

// ─── Internal Mutations (used by webhooks) ─────────────────────────────────────

/** Called by Clerk webhook when organization.created / organization.updated */
export const syncFromClerkWebhook = internalMutation({
  args: {
    clerkOrgId: v.string(),
    name: v.string(),
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    const normalizedSlug = args.slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, "-");

    const existing = await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        slug: normalizedSlug,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("organizations", {
        clerkOrgId: args.clerkOrgId,
        name: args.name,
        slug: normalizedSlug,
        type: "other",
        subscriptionTier: "free",
        updatedAt: Date.now(),
      });
    }
  },
});

/** Called by Stripe webhook to update subscription tier */
export const updateSubscriptionTier = internalMutation({
  args: {
    clerkOrgId: v.string(),
    tier: v.union(v.literal("free"), v.literal("pro")),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const org = await ctx.db
      .query("organizations")
      .withIndex("by_clerkOrgId", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .unique();

    if (!org) {
      console.warn(
        `[Stripe Webhook] Organization not found for clerkOrgId: ${args.clerkOrgId}`
      );
      return;
    }

    await ctx.db.patch(org._id, {
      subscriptionTier: args.tier,
      stripeCustomerId: args.stripeCustomerId ?? org.stripeCustomerId,
      stripeSubscriptionId:
        args.stripeSubscriptionId ?? org.stripeSubscriptionId,
      updatedAt: Date.now(),
    });
  },
});
