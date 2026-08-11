"use client";

import Navbar from "@/components/Navbar";
import { useOrganization, useUser, CreateOrganization, RedirectToSignIn } from "@clerk/nextjs";
import { Building2, ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoaded: isUserLoaded, isSignedIn } = useUser();
  const { isLoaded: isOrgLoaded, organization } = useOrganization();

  // Loading state
  if (!isUserLoaded || !isOrgLoaded) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
          <p className="text-sm font-medium text-muted-foreground">
            Loading workspace...
          </p>
        </div>
      </div>
    );
  }

  // Not signed in → redirect
  if (!isSignedIn) {
    return <RedirectToSignIn />;
  }

  // Signed in but no organization → show Create Organization screen
  if (!organization) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
        <Navbar />
        <main className="container mx-auto px-4 py-12 max-w-2xl">
          <div className="text-center space-y-6">
            {/* Header */}
            <div className="space-y-3">
              <div className="p-4 bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-full w-fit mx-auto">
                <Building2 className="h-10 w-10" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold">
                Create Your Business Account
              </h1>
              <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                To access the dashboard, manage bookings, services, and AI voice
                settings, you need a business organization. Create one below.
              </p>
            </div>

            {/* Clerk CreateOrganization component */}
            <div className="flex justify-center">
              <CreateOrganization
                afterCreateOrganizationUrl="/dashboard"
                skipInvitationScreen={true}
              />
            </div>

            {/* Or go back */}
            <div className="flex items-center gap-3 justify-center pt-4 text-sm text-muted-foreground">
              <span>Not a business owner?</span>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400 font-semibold hover:underline"
              >
                Browse businesses instead
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Has organization → show full dashboard
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <Navbar />
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
