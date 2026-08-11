import { v } from "convex/values";
import { action, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";

// ─── Stripe Checkout ───────────────────────────────────────────────────────────
// Note: @convex-dev/stripe webhooks are handled automatically via registerRoutes
// in http.ts. This action creates a Stripe Checkout Session using the raw
// Stripe Node SDK (the convex-dev/stripe component handles the webhook side).

export const createCheckoutSession = action({
  args: {
    clerkOrgId: v.string(),
    priceId: v.string(),
  },
  handler: async (ctx, args): Promise<{ url: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      throw new Error(
        "STRIPE_SECRET_KEY is not configured. Add it to Convex environment variables."
      );
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Call Stripe API directly via fetch (no extra SDK needed in Convex actions)
    const params = new URLSearchParams({
      "line_items[0][price]": args.priceId,
      "line_items[0][quantity]": "1",
      mode: "subscription",
      success_url: `${appUrl}/dashboard/billing?success=true`,
      cancel_url: `${appUrl}/dashboard/billing?canceled=true`,
      "subscription_data[metadata][clerkOrgId]": args.clerkOrgId,
      "subscription_data[metadata][userId]": identity.subject,
      "customer_email": identity.email ?? "",
    });

    const response = await fetch(
      "https://api.stripe.com/v1/checkout/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeSecretKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      }
    );

    if (!response.ok) {
      const errBody = await response.json();
      throw new Error(
        `Stripe error: ${errBody?.error?.message ?? response.statusText}`
      );
    }

    const session = await response.json();

    if (!session.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    return { url: session.url };
  },
});

// ─── Internal mutation used by Stripe webhook ──────────────────────────────────
// (Also exported from organizations.ts — this one kept for backward compat)
export const syncSubscription = internalMutation({
  args: {
    clerkOrgId: v.string(),
    tier: v.union(v.literal("free"), v.literal("pro")),
    stripeCustomerId: v.optional(v.string()),
    stripeSubscriptionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.runMutation(internal.organizations.updateSubscriptionTier, {
      clerkOrgId: args.clerkOrgId,
      tier: args.tier,
      stripeCustomerId: args.stripeCustomerId,
      stripeSubscriptionId: args.stripeSubscriptionId,
    });
  },
});
