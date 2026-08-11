"use client";

import { use, useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useUser } from "@clerk/nextjs";
import {
  Calendar as CalendarIcon,
  Clock,
  CheckCircle2,
  Mic,
  Sparkles,
  Building2,
  Phone,
  MapPin,
  User,
  Mail,
  Lock,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import VoiceBookingModal from "@/components/voice/VoiceBookingModal";

export default function PublicBookingPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = use(params);
  const { user } = useUser();

  const org = useQuery(api.organizations.getPublicBySlug, { slug: orgSlug });

  const services = useQuery(
    api.services.listPublicByOrgId,
    org?.clerkOrgId ? { orgId: org.clerkOrgId } : "skip"
  );

  const createBooking = useMutation(api.bookings.createBooking);

  // Form State
  const [selectedServiceId, setSelectedServiceId] = useState<Id<"services"> | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // AI Voice Agent Modal State
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);

  // Pre-fill user data if logged in
  useEffect(() => {
    if (user) {
      if (!customerName) setCustomerName(user.fullName || user.firstName || "");
      if (!customerEmail) setCustomerEmail(user.primaryEmailAddress?.emailAddress || "");
      if (!customerPhone) setCustomerPhone(user.primaryPhoneNumber?.phoneNumber || "");
    }
  }, [user]);

  // Fetch available slots dynamically for selected org, service, & date
  const availableSlots = useQuery(
    api.availability.getAvailableSlots,
    org?.clerkOrgId && selectedServiceId && selectedDate
      ? {
          orgId: org.clerkOrgId,
          serviceId: selectedServiceId,
          date: selectedDate,
        }
      : "skip"
  );

  if (org === undefined || services === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <p className="text-sm text-muted-foreground animate-pulse">Loading booking page...</p>
      </div>
    );
  }

  if (org === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4">
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-8 max-w-md text-center shadow-sm">
          <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
          <h1 className="text-xl font-bold">Business Not Found</h1>
          <p className="text-sm text-muted-foreground mt-2">
            The business URL `/b/{orgSlug}` does not exist or has been removed.
          </p>
        </div>
      </div>
    );
  }

  const selectedService = services.find((s: any) => s._id === selectedServiceId);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServiceId || !selectedTimeSlot || !org.clerkOrgId) return;

    setIsSubmitting(true);
    setErrorMsg("");

    try {
      await createBooking({
        orgId: org.clerkOrgId,
        serviceId: selectedServiceId,
        customerName,
        customerEmail,
        customerPhone,
        date: selectedDate,
        startTime: selectedTimeSlot,
        bookedVia: "web",
      });

      setBookingSuccess(true);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to create booking.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header Banner */}
        <div className="bg-white dark:bg-slate-900 border rounded-3xl p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-block px-3 py-1 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 text-xs font-semibold rounded-full uppercase tracking-wider mb-2">
              {org.type}
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
              {org.name}
            </h1>
            {org.description && (
              <p className="text-sm text-muted-foreground mt-1 max-w-xl">{org.description}</p>
            )}

            <div className="flex flex-wrap gap-4 mt-4 text-xs text-muted-foreground">
              {org.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" /> {org.phone}
                </span>
              )}
              {org.address && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {org.address}
                </span>
              )}
            </div>
          </div>

          {/* AI Voice Booking Trigger Button */}
          <div className="flex flex-col items-start md:items-end">
            <button
              onClick={() => {
                if (org.subscriptionTier !== "pro") {
                  alert("AI Voice Assistant booking is available exclusively for Pro plan businesses.");
                } else {
                  setIsVoiceModalOpen(true);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-bold rounded-2xl text-sm transition-all shadow-md hover:shadow-lg"
            >
              <Mic className="h-4 w-4" />
              Book via AI Voice Agent
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            </button>

            {org.subscriptionTier === "free" && (
              <span className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
                <Lock className="h-3 w-3" /> AI Voice (Pro Only)
              </span>
            )}
          </div>
        </div>

        {/* Main Booking Wizard */}
        {bookingSuccess ? (
          <div className="bg-white dark:bg-slate-900 border rounded-3xl p-10 text-center space-y-4 shadow-sm">
            <div className="p-4 bg-emerald-100 text-emerald-600 dark:bg-emerald-950 rounded-full w-16 h-16 mx-auto flex items-center justify-center">
              <CheckCircle2 className="h-10 w-10" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Appointment Confirmed!</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Thank you, <span className="font-semibold">{customerName}</span>. Your booking for{" "}
              <span className="font-semibold text-indigo-600">{selectedService?.name}</span> on{" "}
              <span className="font-semibold">{selectedDate}</span> at <span className="font-semibold">{selectedTimeSlot}</span> has been saved to Convex.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
              <Link
                href="/my-bookings"
                className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl text-sm hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2"
              >
                <CalendarIcon className="h-4 w-4" />
                View My Bookings
              </Link>
              <button
                onClick={() => {
                  setBookingSuccess(false);
                  setSelectedServiceId(null);
                  setSelectedTimeSlot("");
                }}
                className="px-6 py-2.5 border rounded-xl text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Book Another Appointment
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleBookingSubmit} className="bg-white dark:bg-slate-900 border rounded-3xl p-8 shadow-sm space-y-8">
            {errorMsg && (
              <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-sm">
                {errorMsg}
              </div>
            )}

            {/* Step 1: Select Service */}
            <div>
              <h2 className="text-base font-bold mb-4 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">1</span>
                Select Service
              </h2>

              {services.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">No active services offered at the moment.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {services.map((service: any) => (
                    <div
                      key={service._id}
                      onClick={() => {
                        setSelectedServiceId(service._id);
                        setSelectedTimeSlot("");
                      }}
                      className={`p-4 border rounded-2xl cursor-pointer transition-all ${
                        selectedServiceId === service._id
                          ? "border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/40 ring-2 ring-indigo-600"
                          : "hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <h3 className="font-bold text-sm">{service.name}</h3>
                        <span className="font-bold text-indigo-600 text-sm">${service.price}</span>
                      </div>
                      {service.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{service.description}</p>
                      )}
                      <div className="mt-3 flex items-center gap-1 text-[11px] text-muted-foreground">
                        <Clock className="h-3 w-3" /> {service.durationMinutes} minutes
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Step 2: Select Date & Slot */}
            {selectedServiceId && (
              <div className="space-y-4 border-t dark:border-slate-800 pt-6">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">2</span>
                  Choose Date & Time Slot
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Select Date</label>
                    <input
                      type="date"
                      value={selectedDate}
                      min={new Date().toISOString().split("T")[0]}
                      onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setSelectedTimeSlot("");
                      }}
                      className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Available Slots</label>
                    {availableSlots === undefined ? (
                      <p className="text-xs text-muted-foreground py-2 animate-pulse">Calculating available slots...</p>
                    ) : availableSlots.length === 0 ? (
                      <p className="text-xs text-red-500 py-2">No available time slots on this date.</p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 max-h-44 overflow-y-auto pr-1">
                        {availableSlots.map((slot: any) => (
                          <button
                            type="button"
                            key={slot.startTime}
                            onClick={() => setSelectedTimeSlot(slot.startTime)}
                            className={`py-1.5 px-2 text-xs font-semibold rounded-lg border transition-colors ${
                              selectedTimeSlot === slot.startTime
                                ? "bg-indigo-600 text-white border-indigo-600"
                                : "hover:bg-slate-100 dark:hover:bg-slate-800"
                            }`}
                          >
                            {slot.startTime}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Customer Details */}
            {selectedTimeSlot && (
              <div className="space-y-4 border-t dark:border-slate-800 pt-6">
                <h2 className="text-base font-bold flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs">3</span>
                  Your Contact Details
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="Jane Doe"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Email Address *</label>
                    <input
                      type="email"
                      required
                      placeholder="jane@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+1 (555) 000-0000"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-2xl text-sm transition-colors shadow-md disabled:opacity-50 mt-4"
                >
                  {isSubmitting ? "Confirming Booking..." : "Confirm & Save Appointment →"}
                </button>
              </div>
            )}
          </form>
        )}
      </div>

      {/* Voice Booking Modal */}
      {services && (
        <VoiceBookingModal
          isOpen={isVoiceModalOpen}
          onClose={() => setIsVoiceModalOpen(false)}
          orgId={org.clerkOrgId}
          orgName={org.name}
          services={services}
        />
      )}
    </div>
  );
}
