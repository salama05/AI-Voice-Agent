"use client";

import Link from "next/link";
import {
  UserButton,
  OrganizationSwitcher,
  useOrganization,
  useUser,
} from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  LayoutDashboard,
  Settings,
  CreditCard,
  ExternalLink,
  Sparkles,
  BookmarkCheck,
} from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function Navbar() {
  const { organization, isLoaded: isOrgLoaded } = useOrganization();
  const { isSignedIn } = useUser();

  const dbOrg = useQuery(
    api.organizations.getByClerkOrgId,
    organization?.id ? { clerkOrgId: organization.id } : "skip"
  );

  const hasOrg = isOrgLoaded && !!organization;

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between px-4 mx-auto">
        {/* Left side: logo + nav links */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-xl text-primary"
          >
            <Calendar className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
            <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
              VoiceBook
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-4 text-sm font-medium">
            {/* My Bookings link — for any signed in user */}
            {isSignedIn && (
              <Link
                href="/my-bookings"
                className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
              >
                <BookmarkCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                My Bookings
              </Link>
            )}

            {/* Dashboard nav — only when user has an active org */}
            {hasOrg && (
              <>
                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
                <Link
                  href="/dashboard/settings"
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Settings className="h-4 w-4" />
                  Settings
                </Link>
                <Link
                  href="/dashboard/billing"
                  className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <CreditCard className="h-4 w-4" />
                  Billing
                  {dbOrg?.subscriptionTier === "pro" && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm">
                      <Sparkles className="h-3 w-3" /> PRO
                    </span>
                  )}
                </Link>
              </>
            )}
          </nav>
        </div>

        {/* Right side: org switcher + public booking link + user */}
        <div className="flex items-center gap-3">
          {/* Public booking page link — only when org has a slug */}
          {dbOrg?.slug && (
            <Link href={`/b/${dbOrg.slug}`} target="_blank" className="hidden sm:flex">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 border-indigo-200 hover:bg-indigo-50 dark:border-indigo-900 dark:hover:bg-indigo-950"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Public Page
              </Button>
            </Link>
          )}

          <div className="flex items-center gap-3 border-l pl-3 dark:border-slate-800">
            {/* Organization Switcher — always visible for signed-in users */}
            {isSignedIn && (
              <OrganizationSwitcher
                hidePersonal={false}
                afterCreateOrganizationUrl="/dashboard"
                afterSelectOrganizationUrl="/dashboard"
                afterLeaveOrganizationUrl="/"
                createOrganizationMode="modal"
              />
            )}
            <UserButton afterSignOutUrl="/" />
          </div>
        </div>
      </div>
    </header>
  );
}
