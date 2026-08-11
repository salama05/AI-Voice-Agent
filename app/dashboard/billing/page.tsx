"use client";

import { useState, useEffect } from "react";
import { useOrganization } from "@clerk/nextjs";
import { useQuery, useAction } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Sparkles,
  CheckCircle2,
  Mic,
  CreditCard,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

export default function BillingPage() {
  const { organization } = useOrganization();
  const orgId = organization?.id;

  const dbOrg = useQuery(
    api.organizations.getByClerkOrgId,
    orgId ? { clerkOrgId: orgId } : "skip"
  );

  const createCheckout = useAction(api.billing.createCheckoutSession);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successBanner, setSuccessBanner] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("success") === "true") setSuccessBanner(true);
    }
  }, []);

  if (!orgId) return null;

  if (dbOrg === undefined) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Loading billing details...
      </div>
    );
  }

  const priceId = process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID;
  const isPro = dbOrg?.subscriptionTier === "pro";

  const handleUpgradeToPro = async () => {
    if (!priceId) {
      setError(
        "Stripe Pro Price ID is not configured. Add NEXT_PUBLIC_STRIPE_PRO_PRICE_ID to your .env.local file."
      );
      return;
    }
    if (!orgId) return;

    setLoading(true);
    setError("");

    try {
      const res = await createCheckout({ clerkOrgId: orgId, priceId });
      if (res.url) {
        window.location.href = res.url;
      }
    } catch (err: any) {
      setError(err.message || "Failed to open Stripe Checkout.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Billing & Subscription</h1>
        <p className="text-sm text-muted-foreground">
          Manage your plan and unlock the AI Voice Booking Agent.
        </p>
      </div>

      {successBanner && (
        <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 rounded-xl text-sm">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0" />
          <span>
            <strong>Upgrade successful!</strong> Your organization now has access to the AI Voice Booking Agent.
          </span>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-xl text-sm">
          <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div>
            <strong>Configuration Error</strong>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* Current Plan Status */}
      <div className="bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div
            className={`p-4 rounded-2xl ${
              isPro
                ? "bg-amber-100 text-amber-600 dark:bg-amber-950"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800"
            }`}
          >
            <Sparkles className="h-8 w-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold capitalize">
                {dbOrg?.subscriptionTier ?? "free"} Plan
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  isPro
                    ? "bg-amber-500 text-white"
                    : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300"
                }`}
              >
                {isPro ? "Active" : "Free Tier"}
              </span>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              {isPro
                ? "Full AI Voice Agent access is enabled for your organization."
                : "Upgrade to Pro to enable the AI Voice Booking Assistant for your clients."}
            </p>
            {dbOrg?.stripeSubscriptionId && (
              <p className="text-xs text-muted-foreground mt-1 font-mono">
                Subscription: {dbOrg.stripeSubscriptionId}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Plan Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Free Plan */}
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Free Plan</h3>
              {!isPro && (
                <span className="text-xs font-semibold px-2.5 py-1 bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 rounded-full">
                  Current Plan
                </span>
              )}
            </div>
            <div className="text-3xl font-extrabold mt-3">
              $0{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / month
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Standard booking tools for small service providers.
            </p>
            <ul className="space-y-3 mt-6 text-sm">
              {[
                "Public Booking Page (/b/[slug])",
                "Unlimited Web Form Bookings",
                "Custom Services & Pricing",
                "Weekly Working Hours Setup",
                "Real-time Slot Availability",
              ].map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                  {f}
                </li>
              ))}
              <li className="flex items-center gap-2 text-muted-foreground line-through">
                AI Voice Agent Booking
              </li>
            </ul>
          </div>
          <div className="py-2.5 border rounded-xl text-center text-sm font-medium text-muted-foreground">
            {!isPro ? "Current Plan" : "Included in Pro"}
          </div>
        </div>

        {/* Pro Plan */}
        <div className="bg-gradient-to-b from-indigo-950 to-slate-900 text-white border border-indigo-700 rounded-2xl p-6 shadow-xl flex flex-col justify-between space-y-6 relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-32 h-32 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full blur-3xl opacity-30 pointer-events-none" />

          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Pro Plan</h3>
              <span className="px-2.5 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold rounded-full">
                Recommended
              </span>
            </div>
            <div className="text-3xl font-extrabold mt-3">
              $29{" "}
              <span className="text-sm font-normal text-indigo-200">
                / month
              </span>
            </div>
            <p className="text-xs text-indigo-200 mt-2">
              Full AI Voice booking assistant powered by Google Gemini.
            </p>
            <ul className="space-y-3 mt-6 text-sm">
              {[
                "Everything in Free Plan",
                "Google Gemini AI Voice Agent",
                "Real-time Spoken Conversation",
                "Live Slot Validation via Voice",
                "Multi-turn Conversation Memory",
                "Priority Support",
              ].map((f, i) => (
                <li key={f} className="flex items-center gap-2">
                  <CheckCircle2
                    className={`h-4 w-4 flex-shrink-0 ${
                      i >= 1 ? "text-amber-400" : "text-emerald-400"
                    }`}
                  />
                  <span className={i >= 1 ? "text-amber-100" : ""}>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            onClick={handleUpgradeToPro}
            disabled={loading || isPro || !priceId}
            className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-bold rounded-xl text-sm transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isPro
              ? "✓ Active — You're on Pro"
              : loading
              ? "Opening Stripe Checkout..."
              : !priceId
              ? "⚠ Configure STRIPE_PRO_PRICE_ID"
              : "Upgrade to Pro — $29/mo"}
          </button>

          {!priceId && (
            <p className="text-xs text-amber-300 text-center -mt-3">
              Set <code className="bg-white/10 px-1 rounded">NEXT_PUBLIC_STRIPE_PRO_PRICE_ID</code> in .env.local
            </p>
          )}
        </div>
      </div>

      {/* Webhook Setup Notice */}
      <div className="bg-slate-50 dark:bg-slate-900 border rounded-2xl p-5 space-y-3">
        <h4 className="text-sm font-bold flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-indigo-600" />
          Stripe Webhook Configuration Required
        </h4>
        <p className="text-xs text-muted-foreground">
          For subscription status to sync automatically, add this webhook endpoint in your{" "}
          <a
            href="https://dashboard.stripe.com/test/webhooks"
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-600 underline inline-flex items-center gap-0.5"
          >
            Stripe Dashboard <ExternalLink className="h-3 w-3" />
          </a>
          :
        </p>
        <code className="block bg-slate-100 dark:bg-slate-800 px-4 py-2.5 rounded-lg text-xs font-mono break-all">
          {process.env.NEXT_PUBLIC_CONVEX_SITE_URL ?? "https://your-deployment.convex.site"}
          /stripe/webhook
        </code>
        <p className="text-xs text-muted-foreground">
          Subscribe to: <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">checkout.session.completed</code>{" "}
          <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">customer.subscription.updated</code>{" "}
          <code className="bg-slate-100 dark:bg-slate-800 px-1 rounded">customer.subscription.deleted</code>
        </p>
      </div>
    </div>
  );
}
