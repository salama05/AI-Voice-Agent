"use client";

import { useState } from "react";
import Link from "next/link";
import {
  UserButton,
  SignInButton,
  SignUpButton,
  useUser,
  useOrganization,
  CreateOrganization,
} from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Calendar,
  Mic,
  Sparkles,
  Building2,
  ShieldCheck,
  ArrowRight,
  Search,
  MapPin,
  Star,
  ChevronDown,
  Plus,
  LayoutDashboard,
  X,
} from "lucide-react";

const BUSINESS_TYPE_LABELS: Record<string, string> = {
  salon: "Beauty & Hair",
  dentist: "Dental & Medical",
  consultant: "Consulting",
  technology: "Tech Services",
  fitness: "Fitness & Wellness",
  other: "Other",
};

const BUSINESS_TYPE_COLORS: Record<string, string> = {
  salon: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
  dentist: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  consultant: "bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300",
  technology: "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
  fitness: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  other: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export default function Home() {
  const { isSignedIn, isLoaded } = useUser();
  const { organization, isLoaded: isOrgLoaded } = useOrganization();

  const businesses = useQuery(api.organizations.listAllPublic, {});

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showCreateOrg, setShowCreateOrg] = useState(false);

  const hasOrg = isOrgLoaded && !!organization;

  // Filtered businesses
  const filtered = (businesses ?? []).filter((b: any) => {
    const matchesSearch =
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      (b.description ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || b.type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col">

      {/* ── Sticky Header ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <Calendar className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
            VoiceBook
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {isLoaded && (
            <>
              {isSignedIn ? (
                <div className="flex items-center gap-3">
                  {hasOrg ? (
                    // Business owner → Dashboard link
                    <Link
                      href="/dashboard"
                      className="hidden sm:flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                  ) : (
                    // Regular user → Create Business Account button
                    <button
                      onClick={() => setShowCreateOrg(true)}
                      className="hidden sm:flex items-center gap-1.5 px-4 py-2 border border-indigo-300 dark:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-xl text-sm font-semibold transition-colors"
                    >
                      <Plus className="h-4 w-4" />
                      Register Business
                    </button>
                  )}
                  <UserButton afterSignOutUrl="/" />
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <SignInButton mode="modal">
                    <button className="px-4 py-2 border rounded-xl text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                      Sign In
                    </button>
                  </SignInButton>
                  <SignUpButton mode="modal">
                    <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm">
                      Sign Up Free
                    </button>
                  </SignUpButton>
                </div>
              )}
            </>
          )}
        </div>
      </header>

      {/* ── Create Organization Modal ──────────────────────────────── */}
      {showCreateOrg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden">
            <button
              onClick={() => setShowCreateOrg(false)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <CreateOrganization
              afterCreateOrganizationUrl="/dashboard"
              skipInvitationScreen={true}
            />
          </div>
        </div>
      )}

      <main className="flex-1 flex flex-col">

        {/* ── Hero Section ──────────────────────────────────────────── */}
        <section className="relative overflow-hidden bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-950 text-white py-20 md:py-28 px-4">
          {/* Decorative blobs */}
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="container mx-auto max-w-4xl text-center relative space-y-7">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Booking Platform
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
              Book Any Service,{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-amber-400 bg-clip-text text-transparent">
                Instantly
              </span>
            </h1>

            <p className="text-lg md:text-xl text-slate-300 max-w-2xl mx-auto leading-relaxed">
              Discover local salons, clinics, and consultants — book in seconds
              via web form or our AI Voice Agent. No account needed to book.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-2">
              {/* Primary CTA: scroll to businesses */}
              <a
                href="#businesses"
                className="group px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-2xl text-base transition-all shadow-lg shadow-indigo-900/40 flex items-center gap-2"
              >
                Browse Businesses
                <ChevronDown className="h-5 w-5 group-hover:translate-y-0.5 transition-transform" />
              </a>

              {/* Secondary CTA: role-aware */}
              {isLoaded && (
                <>
                  {!isSignedIn ? (
                    <SignUpButton mode="modal">
                      <button className="px-8 py-3.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold rounded-2xl text-base transition-all flex items-center gap-2 backdrop-blur">
                        <Building2 className="h-5 w-5" />
                        Register Your Business
                      </button>
                    </SignUpButton>
                  ) : hasOrg ? (
                    <Link
                      href="/dashboard"
                      className="px-8 py-3.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold rounded-2xl text-base transition-all flex items-center gap-2 backdrop-blur"
                    >
                      <LayoutDashboard className="h-5 w-5" />
                      Open Dashboard
                    </Link>
                  ) : (
                    <button
                      onClick={() => setShowCreateOrg(true)}
                      className="px-8 py-3.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold rounded-2xl text-base transition-all flex items-center gap-2 backdrop-blur"
                    >
                      <Building2 className="h-5 w-5" />
                      Register Your Business
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Feature pills */}
            <div className="flex flex-wrap justify-center gap-3 pt-4 text-xs text-slate-400">
              {[
                { icon: "🆓", text: "Free to book" },
                { icon: "🎙️", text: "AI Voice Agent (Pro businesses)" },
                { icon: "⚡", text: "Real-time availability" },
                { icon: "🔒", text: "No login needed to book" },
              ].map((f) => (
                <span
                  key={f.text}
                  className="flex items-center gap-1.5 px-3 py-1 bg-white/5 rounded-full border border-white/10"
                >
                  <span>{f.icon}</span>
                  {f.text}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── How It Works (for businesses) ────────────────────────── */}
        <section className="py-16 px-4 bg-white dark:bg-slate-900 border-b dark:border-slate-800">
          <div className="container mx-auto max-w-5xl">
            <div className="text-center mb-10">
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2">
                For Business Owners
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Go live in 3 steps
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  icon: Building2,
                  color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950",
                  title: "Create Business Account",
                  desc: "Sign up, create an organization, and configure your business profile and working hours.",
                },
                {
                  step: "02",
                  icon: Calendar,
                  color: "text-violet-600 bg-violet-50 dark:bg-violet-950",
                  title: "Add Your Services",
                  desc: "List services with pricing, duration, and descriptions. Set your weekly availability.",
                },
                {
                  step: "03",
                  icon: Mic,
                  color: "text-amber-600 bg-amber-50 dark:bg-amber-950",
                  title: "Share & Get Bookings",
                  desc: "Share your booking link. Upgrade to Pro to enable the AI Voice Agent for clients.",
                },
              ].map((step) => (
                <div
                  key={step.step}
                  className="relative bg-slate-50 dark:bg-slate-800/50 border dark:border-slate-800 rounded-2xl p-6 flex flex-col gap-4"
                >
                  <span className="absolute top-5 right-5 text-4xl font-black text-slate-100 dark:text-slate-800 select-none">
                    {step.step}
                  </span>
                  <div className={`p-3 rounded-xl w-fit ${step.color}`}>
                    <step.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-bold text-base">{step.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="text-center mt-8">
              {isLoaded && (
                <>
                  {!isSignedIn ? (
                    <SignUpButton mode="modal">
                      <button className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm">
                        <Plus className="h-4 w-4" />
                        Register Your Business — Free
                      </button>
                    </SignUpButton>
                  ) : !hasOrg ? (
                    <button
                      onClick={() => setShowCreateOrg(true)}
                      className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm"
                    >
                      <Plus className="h-4 w-4" />
                      Create Business Account
                    </button>
                  ) : (
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm"
                    >
                      <LayoutDashboard className="h-4 w-4" />
                      Go to Dashboard
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </section>

        {/* ── Businesses Marketplace ────────────────────────────────── */}
        <section id="businesses" className="py-16 px-4 flex-1">
          <div className="container mx-auto max-w-6xl space-y-8">
            <div className="text-center space-y-2">
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest">
                Find & Book
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Available Businesses
              </h2>
              <p className="text-sm text-muted-foreground">
                Click any business to view their services and available time slots.
              </p>
            </div>

            {/* Search + Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search businesses..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border rounded-xl text-sm bg-white dark:bg-slate-900 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-shadow"
                />
              </div>

              <div className="flex gap-2 flex-wrap">
                {["all", "salon", "dentist", "consultant", "technology", "fitness"].map(
                  (type) => (
                    <button
                      key={type}
                      onClick={() => setTypeFilter(type)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap ${
                        typeFilter === type
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-white dark:bg-slate-900 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {type === "all"
                        ? "All Types"
                        : BUSINESS_TYPE_LABELS[type] ?? type}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Business Cards Grid */}
            {businesses === undefined ? (
              // Loading skeleton
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-2xl p-5 space-y-3 animate-pulse"
                  >
                    <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
                    <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
                    <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-full" />
                    <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-2/3" />
                    <div className="h-9 bg-indigo-100 dark:bg-indigo-950 rounded-xl w-full mt-2" />
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 space-y-4">
                <div className="p-5 bg-slate-100 dark:bg-slate-900 rounded-full w-fit mx-auto">
                  <Building2 className="h-10 w-10 text-muted-foreground" />
                </div>
                <p className="font-semibold text-lg">No businesses found</p>
                <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                  {search || typeFilter !== "all"
                    ? "Try adjusting your search or filters."
                    : "No businesses have set up their booking page yet. Be the first!"}
                </p>
                {isLoaded && !isSignedIn && (
                  <SignUpButton mode="modal">
                    <button className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm mt-2 transition-colors">
                      <Plus className="h-4 w-4" />
                      List Your Business
                    </button>
                  </SignUpButton>
                )}
                {isLoaded && isSignedIn && !hasOrg && (
                  <button
                    onClick={() => setShowCreateOrg(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm mt-2 transition-colors"
                  >
                    <Plus className="h-4 w-4" />
                    List Your Business
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filtered.map((biz: any) => (
                  <BusinessCard key={biz._id} biz={biz} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* ── Plans Section ─────────────────────────────────────────── */}
        <section className="py-16 px-4 bg-white dark:bg-slate-900 border-t dark:border-slate-800">
          <div className="container mx-auto max-w-4xl text-center space-y-10">
            <div>
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-widest mb-2">
                Pricing
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Simple, transparent pricing
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto text-left">
              {/* Free */}
              <div className="border dark:border-slate-800 rounded-2xl p-6 space-y-4">
                <div>
                  <h3 className="font-bold text-lg">Free</h3>
                  <div className="text-3xl font-extrabold mt-1">
                    $0 <span className="text-sm font-normal text-muted-foreground">/mo</span>
                  </div>
                </div>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {[
                    "Public booking page",
                    "Unlimited web form bookings",
                    "Custom services & pricing",
                    "Weekly schedule config",
                  ].map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <span className="text-emerald-500">✓</span> {f}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Pro */}
              <div className="border-2 border-indigo-600 dark:border-indigo-500 rounded-2xl p-6 space-y-4 relative overflow-hidden">
                <span className="absolute top-3 right-3 px-2.5 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold rounded-full">
                  Pro
                </span>
                <div>
                  <h3 className="font-bold text-lg">Pro</h3>
                  <div className="text-3xl font-extrabold mt-1">
                    $29 <span className="text-sm font-normal text-muted-foreground">/mo</span>
                  </div>
                </div>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  {[
                    "Everything in Free",
                    "AI Voice Agent (Gemini)",
                    "Multi-turn voice conversations",
                    "Real-time slot validation",
                    "Priority support",
                  ].map((f, i) => (
                    <li key={f} className="flex items-center gap-2">
                      <span className={i >= 1 ? "text-amber-500" : "text-emerald-500"}>✓</span>
                      <span className={i >= 1 ? "text-foreground font-medium" : ""}>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ── Platform Features (condensed) ─────────────────────────── */}
        <section className="py-14 px-4 bg-slate-50 dark:bg-slate-950 border-t dark:border-slate-800">
          <div className="container mx-auto max-w-5xl">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {[
                {
                  icon: Building2,
                  color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60",
                  title: "Multi-Tenant B2B",
                  desc: "Isolated workspaces for every business. Custom services, pricing, and availability per org.",
                },
                {
                  icon: Mic,
                  color: "text-violet-600 bg-violet-50 dark:bg-violet-950/60",
                  title: "AI Voice Agent (Pro)",
                  desc: "Google Gemini-powered voice assistant that handles booking conversations naturally.",
                },
                {
                  icon: ShieldCheck,
                  color: "text-amber-600 bg-amber-50 dark:bg-amber-950/60",
                  title: "Stripe + Clerk Auth",
                  desc: "Secure billing with test-mode Stripe and organization-based auth via Clerk.",
                },
              ].map((f) => (
                <div
                  key={f.title}
                  className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-2xl p-6 shadow-sm"
                >
                  <div className={`p-3 rounded-xl w-fit mb-4 ${f.color}`}>
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-bold text-base">{f.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1.5">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ────────────────────────────────────────────────────── */}
      <footer className="border-t dark:border-slate-800 py-6 px-4 text-center text-xs text-muted-foreground bg-white dark:bg-slate-900">
        © 2026 VoiceBook SaaS. Built with Next.js, Convex, Clerk & Google AI Studio.
      </footer>
    </div>
  );
}

// ── Business Card Component ───────────────────────────────────────────────────
function BusinessCard({ biz }: { biz: any }) {
  const typeLabel = BUSINESS_TYPE_LABELS[biz.type] ?? biz.type;
  const typeColor =
    BUSINESS_TYPE_COLORS[biz.type] ?? BUSINESS_TYPE_COLORS.other;

  return (
    <div className="group bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-900 transition-all flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-base truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
            {biz.name}
          </h3>
          <span
            className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${typeColor}`}
          >
            {typeLabel}
          </span>
        </div>
        {biz.subscriptionTier === "pro" && (
          <div
            className="flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full text-[10px] font-bold flex-shrink-0"
            title="AI Voice Booking Available"
          >
            <Sparkles className="h-3 w-3" />
            AI Voice
          </div>
        )}
      </div>

      {/* Description */}
      {biz.description ? (
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {biz.description}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground/50 italic">
          No description provided
        </p>
      )}

      {/* Stats */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground border-t dark:border-slate-800 pt-3">
        <span className="flex items-center gap-1">
          <Star className="h-3.5 w-3.5 text-amber-400" />
          {biz.serviceCount} service{biz.serviceCount !== 1 ? "s" : ""}
        </span>
        <span className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-indigo-400" />
          From ${biz.startingPrice}
        </span>
      </div>

      {/* CTA */}
      <Link
        href={`/b/${biz.slug}`}
        className="w-full text-center py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
      >
        Book Now
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
