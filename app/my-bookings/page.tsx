"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Navbar from "@/components/Navbar";
import {
  Calendar,
  Clock,
  Building2,
  CheckCircle2,
  XCircle,
  Mic,
  Globe,
  ArrowRight,
  Trash2,
  ExternalLink,
  AlertCircle,
  Sparkles,
  Phone,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function MyBookingsPage() {
  const { isSignedIn, isLoaded, user } = useUser();

  const bookings = useQuery(
    api.bookings.listMyBookings,
    isSignedIn ? {} : "skip"
  );

  const cancelBooking = useMutation(api.bookings.cancelBooking);
  const [cancellingId, setCancellingId] = useState<Id<"bookings"> | null>(null);
  const [actionError, setActionError] = useState("");

  const handleCancel = async (bookingId: Id<"bookings">) => {
    if (!confirm("Are you sure you want to cancel this appointment?")) return;

    setCancellingId(bookingId);
    setActionError("");

    try {
      await cancelBooking({ bookingId });
    } catch (err: any) {
      setActionError(err.message || "Failed to cancel booking.");
    } finally {
      setCancellingId(null);
    }
  };

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            <p className="text-sm font-medium text-muted-foreground">
              Loading your bookings...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
        <Navbar />
        <main className="container mx-auto px-4 py-16 text-center max-w-md my-auto space-y-6">
          <div className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-3xl p-8 shadow-xl space-y-4">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-full w-fit mx-auto">
              <Calendar className="h-10 w-10" />
            </div>
            <h1 className="text-2xl font-bold">Sign in to View Your Bookings</h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Log in to track, manage, or cancel all your appointments booked via web or AI Voice.
            </p>
            <Link
              href="/"
              className="inline-flex items-center justify-center w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm"
            >
              Go to Home & Sign In
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 flex flex-col">
      <Navbar />

      <main className="container mx-auto px-4 py-8 max-w-5xl flex-1 space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b dark:border-slate-800 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                My Bookings
              </h1>
              {bookings && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300">
                  {bookings.length}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              All your appointments created via Web Form or AI Voice Agent.
            </p>
          </div>

          <Link
            href="/#businesses"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-colors shadow-sm w-fit"
          >
            <Calendar className="h-4 w-4" />
            Book New Appointment
          </Link>
        </div>

        {/* Action Error */}
        {actionError && (
          <div className="flex items-center gap-3 p-4 bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-2xl text-sm">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {/* Bookings List */}
        {bookings === undefined ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-2xl p-6 space-y-3 animate-pulse"
              >
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
                <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
                <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-3xl p-12 text-center space-y-4 shadow-sm max-w-lg mx-auto">
            <div className="p-4 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 rounded-full w-fit mx-auto">
              <Calendar className="h-10 w-10" />
            </div>
            <h2 className="text-xl font-bold">No Bookings Found</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              You haven't scheduled any appointments yet. Browse our verified businesses and try booking via web or AI Voice!
            </p>
            <Link
              href="/#businesses"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm"
            >
              Browse Businesses
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {bookings.map((booking: any) => {
              const isCancelled = booking.status === "cancelled";
              const isVoice = booking.bookedVia === "ai_voice";

              return (
                <div
                  key={booking._id}
                  className={`bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-4 transition-all ${
                    isCancelled
                      ? "border-slate-200 dark:border-slate-800 opacity-70"
                      : "border-indigo-100 dark:border-indigo-950 hover:border-indigo-300 dark:hover:border-indigo-800"
                  }`}
                >
                  {/* Top Bar: Business & Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-lg">{booking.orgName}</h3>
                        {booking.orgSlug && (
                          <Link
                            href={`/b/${booking.orgSlug}`}
                            target="_blank"
                            className="text-muted-foreground hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                            title="Visit public booking page"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mt-0.5">
                        {booking.orgType}
                      </p>
                    </div>

                    {/* Method Badge */}
                    <div className="flex flex-col items-end gap-1">
                      {isVoice ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-bold rounded-full shadow-sm">
                          <Sparkles className="h-3 w-3" />
                          AI Voice Agent
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold rounded-full">
                          <Globe className="h-3 w-3 text-indigo-500" />
                          Web Form
                        </span>
                      )}

                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          isCancelled
                            ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        {isCancelled ? (
                          <>
                            <XCircle className="h-3 w-3" /> Cancelled
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3" /> Confirmed
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Middle Details: Service & Schedule */}
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between font-semibold text-sm">
                      <span className="text-slate-900 dark:text-white">
                        {booking.serviceName}
                      </span>
                      {booking.servicePrice > 0 && (
                        <span className="text-indigo-600 dark:text-indigo-400">
                          ${booking.servicePrice}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {booking.date}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-indigo-500" />
                        <span>
                          {booking.startTime} – {booking.endTime} ({booking.serviceDuration} min)
                        </span>
                      </div>
                    </div>

                    {booking.notes && (
                      <p className="text-[11px] text-muted-foreground pt-1 italic">
                        "{booking.notes}"
                      </p>
                    )}
                  </div>

                  {/* Bottom Footer: Customer Contact & Cancel Option */}
                  <div className="flex items-center justify-between border-t dark:border-slate-800 pt-3 text-xs">
                    <div className="text-muted-foreground space-y-0.5">
                      <p className="font-medium text-slate-800 dark:text-slate-200">
                        {booking.customerName}
                      </p>
                      <p>{booking.customerPhone}</p>
                    </div>

                    {!isCancelled && (
                      <button
                        onClick={() => handleCancel(booking._id)}
                        disabled={cancellingId === booking._id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950 border border-red-200 dark:border-red-900 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {cancellingId === booking._id
                          ? "Cancelling..."
                          : "Cancel Appointment"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
