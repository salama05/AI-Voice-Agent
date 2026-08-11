"use client";

import { useState, useEffect } from "react";
import { useOrganization } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Calendar,
  Sparkles,
  Users,
  Mic,
  Clock,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Building,
  Plus,
} from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const { organization } = useOrganization();
  const orgId = organization?.id;

  const dbOrg = useQuery(
    api.organizations.getByClerkOrgId,
    orgId ? { clerkOrgId: orgId } : "skip"
  );

  const bookings = useQuery(
    api.bookings.listByOrgId,
    orgId ? { orgId } : "skip"
  );

  const services = useQuery(
    api.services.listByOrgId,
    orgId ? { orgId } : "skip"
  );

  const upsertOrg = useMutation(api.organizations.upsertOrganization);

  const [setupForm, setSetupForm] = useState({
    name: organization?.name || "",
    slug: organization?.name?.toLowerCase().replace(/[^a-z0-9-]/g, "-") || "my-business",
    type: "salon",
    description: "",
    phone: "",
    address: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (organization?.name && !dbOrg) {
      setSetupForm((prev) => ({
        ...prev,
        name: organization.name,
        slug: organization.name.toLowerCase().replace(/[^a-z0-9]/g, "-"),
      }));
    }
  }, [organization, dbOrg]);

  const handleSetupOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    setIsSubmitting(true);
    setErrorMsg("");

    try {
      await upsertOrg({
        clerkOrgId: orgId,
        name: setupForm.name,
        slug: setupForm.slug,
        type: setupForm.type,
        description: setupForm.description,
        phone: setupForm.phone,
        address: setupForm.address,
      });
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to setup business profile.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!orgId) return null;

  if (dbOrg === undefined) {
    return <div className="p-8 text-center text-muted-foreground">Loading workspace details...</div>;
  }

  // If org profile hasn't been saved in database yet, show business setup wizard
  if (dbOrg === null) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-8 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-indigo-100 dark:bg-indigo-950 text-indigo-600 rounded-xl">
              <Building className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Configure Business Profile</h2>
              <p className="text-sm text-muted-foreground">Set up your salon, clinic, or service business to start receiving bookings.</p>
            </div>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSetupOrg} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Business Name</label>
              <input
                type="text"
                required
                value={setupForm.name}
                onChange={(e) => setSetupForm({ ...setupForm, name: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg dark:bg-slate-800 dark:border-slate-700"
                placeholder="e.g. Elegance Salon & Spa"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Public URL Handle (Slug)</label>
              <div className="flex items-center">
                <span className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-r-0 rounded-l-lg text-xs text-muted-foreground font-mono">
                  /b/
                </span>
                <input
                  type="text"
                  required
                  value={setupForm.slug}
                  onChange={(e) => setSetupForm({ ...setupForm, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })}
                  className="w-full px-3 py-2 border rounded-r-lg dark:bg-slate-800 dark:border-slate-700 font-mono text-sm"
                  placeholder="elegance-salon"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Business Type</label>
              <select
                value={setupForm.type}
                onChange={(e) => setSetupForm({ ...setupForm, type: e.target.value })}
                className="w-full px-3 py-2 border rounded-lg dark:bg-slate-800 dark:border-slate-700"
              >
                <option value="salon">Beauty & Hair Salon</option>
                <option value="dentist">Dental & Medical Clinic</option>
                <option value="consultant">Consulting & Advisory</option>
                <option value="technology">Tech & Services</option>
                <option value="other">Other Business</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">Short Description</label>
              <textarea
                value={setupForm.description}
                onChange={(e) => setSetupForm({ ...setupForm, description: e.target.value })}
                rows={2}
                className="w-full px-3 py-2 border rounded-lg dark:bg-slate-800 dark:border-slate-700 text-sm"
                placeholder="Providing luxury hair treatments and spa services..."
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : "Save & Continue to Dashboard"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalBookings = bookings?.length || 0;
  const aiBookings = bookings?.filter((b: any) => b.bookedVia === "ai_voice").length || 0;
  const activeServices = services?.filter((s: any) => s.active).length || 0;

  return (
    <div className="space-y-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 rounded-2xl shadow-md">
        <div>
          <div className="flex items-center gap-2 text-indigo-200 text-xs font-semibold uppercase tracking-wider mb-1">
            <span>{dbOrg.type}</span> • <span>{dbOrg.subscriptionTier.toUpperCase()} PLAN</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold">{dbOrg.name}</h1>
          <p className="text-sm text-indigo-200 mt-1">
            Public Link:{" "}
            <Link
              href={`/b/${dbOrg.slug}`}
              target="_blank"
              className="underline font-mono hover:text-white"
            >
              /b/{dbOrg.slug}
            </Link>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href={`/b/${dbOrg.slug}`}
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white text-indigo-950 font-medium rounded-xl hover:bg-indigo-50 transition-colors shadow-sm text-sm"
          >
            <ExternalLink className="h-4 w-4" />
            View Public Booking Page
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase">Total Bookings</span>
            <Calendar className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold mt-2">{totalBookings}</div>
          <p className="text-xs text-muted-foreground mt-1">All time customer bookings</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase">AI Voice Bookings</span>
            <Mic className="h-4 w-4 text-violet-600" />
          </div>
          <div className="text-2xl font-bold mt-2 text-violet-600">{aiBookings}</div>
          <p className="text-xs text-muted-foreground mt-1">Booked via AI Assistant</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase">Active Services</span>
            <Users className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold mt-2">{activeServices}</div>
          <p className="text-xs text-muted-foreground mt-1">Services ready for booking</p>
        </div>

        <div className="bg-white dark:bg-slate-900 border rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium uppercase">Subscription Plan</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold mt-2 capitalize flex items-center gap-2">
            {dbOrg.subscriptionTier}
            {dbOrg.subscriptionTier === "free" && (
              <Link href="/dashboard/billing" className="text-xs text-indigo-600 underline font-normal">
                Upgrade
              </Link>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {dbOrg.subscriptionTier === "pro" ? "AI Voice Agent Unlocked" : "Standard Booking Only"}
          </p>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold">Recent Appointments</h2>
            <p className="text-xs text-muted-foreground">Manage and review incoming customer bookings.</p>
          </div>

          <Link
            href="/dashboard/settings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border rounded-lg text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Manage Services
          </Link>
        </div>

        {!bookings || bookings.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed rounded-xl">
            <Calendar className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
            <p className="font-medium text-sm">No bookings recorded yet.</p>
            <p className="text-xs text-muted-foreground mt-1">Share your public link to start receiving client appointments.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-muted-foreground uppercase">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Channel</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {bookings.map((booking: any) => (
                  <tr key={booking._id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                    <td className="py-3.5 px-4 font-medium">
                      <div>{booking.customerName}</div>
                      <div className="text-xs text-muted-foreground">{booking.customerPhone || booking.customerEmail}</div>
                    </td>
                    <td className="py-3.5 px-4">{booking.serviceName}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{booking.date} at {booking.startTime} - {booking.endTime}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      {booking.bookedVia === "ai_voice" ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          <Mic className="h-3 w-3" /> AI Voice
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          Web Form
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {booking.status === "confirmed" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-red-600">
                          <XCircle className="h-3.5 w-3.5" /> Cancelled
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
