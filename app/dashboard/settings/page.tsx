"use client";

import { useState, useEffect } from "react";
import { useOrganization } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import {
  Clock,
  Plus,
  Trash2,
  Save,
  Building2,
  Check,
  AlertCircle,
} from "lucide-react";

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const DEFAULT_SCHEDULE = DAYS_OF_WEEK.map((_, index) => ({
  dayOfWeek: index,
  startTime: "09:00",
  endTime: "17:00",
  isClosed: index === 0 || index === 6, // Closed on Sunday & Saturday by default
  slotDurationMinutes: 30,
}));

export default function SettingsPage() {
  const { organization } = useOrganization();
  const orgId = organization?.id;

  // Data queries
  const dbOrg = useQuery(
    api.organizations.getByClerkOrgId,
    orgId ? { clerkOrgId: orgId } : "skip"
  );

  const services = useQuery(
    api.services.listByOrgId,
    orgId ? { orgId } : "skip"
  );

  const availability = useQuery(
    api.availability.getByOrgId,
    orgId ? { orgId } : "skip"
  );

  // Mutations
  const upsertOrg = useMutation(api.organizations.upsertOrganization);
  const createService = useMutation(api.services.createService);
  const deleteService = useMutation(api.services.deleteService);
  const setWeeklyAvailability = useMutation(
    api.availability.setWeeklyAvailability
  );

  // UI state
  const [activeTab, setActiveTab] = useState<"profile" | "services" | "hours">(
    "profile"
  );

  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: "",
    slug: "",
    type: "salon",
    description: "",
    address: "",
    phone: "",
    timezone: "UTC",
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Service form
  const [isAddingService, setIsAddingService] = useState(false);
  const [serviceForm, setServiceForm] = useState({
    name: "",
    description: "",
    durationMinutes: 30,
    price: 50,
  });
  const [serviceSaving, setServiceSaving] = useState(false);

  // Hours form
  const [weeklyHours, setWeeklyHours] = useState(DEFAULT_SCHEDULE);
  const [hoursSaving, setHoursSaving] = useState(false);
  const [hoursMsg, setHoursMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Populate profile form from DB
  useEffect(() => {
    if (dbOrg) {
      setProfileForm({
        name: dbOrg.name ?? "",
        slug: dbOrg.slug ?? "",
        type: (dbOrg as any).type ?? "salon",
        description: (dbOrg as any).description ?? "",
        address: (dbOrg as any).address ?? "",
        phone: (dbOrg as any).phone ?? "",
        timezone: (dbOrg as any).timezone ?? "UTC",
      });
    } else if (organization?.name) {
      setProfileForm((prev) => ({
        ...prev,
        name: organization.name,
        slug: organization.name.toLowerCase().replace(/[^a-z0-9]/g, "-"),
      }));
    }
  }, [dbOrg, organization?.name]);

  // Populate weekly hours from DB
  useEffect(() => {
    if (availability && availability.length > 0) {
      setWeeklyHours((prev) =>
        prev.map((day) => {
          const match = availability.find(
            (a: any) => a.dayOfWeek === day.dayOfWeek
          );
          return match
            ? {
                dayOfWeek: match.dayOfWeek,
                startTime: match.startTime,
                endTime: match.endTime,
                isClosed: match.isClosed,
                slotDurationMinutes: match.slotDurationMinutes,
              }
            : day;
        })
      );
    }
  }, [availability]);

  if (!orgId) return null;

  // ─── Handlers ────────────────────────────────────────────────────────────────

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    try {
      await upsertOrg({
        clerkOrgId: orgId,
        name: profileForm.name,
        slug: profileForm.slug,
        type: profileForm.type,
        description: profileForm.description || undefined,
        address: profileForm.address || undefined,
        phone: profileForm.phone || undefined,
        timezone: profileForm.timezone || undefined,
      });
      setProfileMsg({ type: "success", text: "Business profile saved successfully!" });
    } catch (err: any) {
      setProfileMsg({ type: "error", text: err.message || "Failed to save profile." });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setServiceSaving(true);
    try {
      await createService({
        orgId,
        name: serviceForm.name,
        description: serviceForm.description || undefined,
        durationMinutes: Number(serviceForm.durationMinutes),
        price: Number(serviceForm.price),
      });
      setServiceForm({ name: "", description: "", durationMinutes: 30, price: 50 });
      setIsAddingService(false);
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setServiceSaving(false);
    }
  };

  const handleDeleteService = async (serviceId: Id<"services">) => {
    if (!confirm("Delete this service? This cannot be undone.")) return;
    await deleteService({ serviceId });
  };

  const handleSaveHours = async () => {
    setHoursSaving(true);
    setHoursMsg(null);
    try {
      await setWeeklyAvailability({ orgId, schedules: weeklyHours });
      setHoursMsg({ type: "success", text: "Working hours saved!" });
      setTimeout(() => setHoursMsg(null), 4000);
    } catch (err: any) {
      setHoursMsg({ type: "error", text: err.message || "Failed to save hours." });
    } finally {
      setHoursSaving(false);
    }
  };

  const updateDay = (
    index: number,
    field: keyof (typeof weeklyHours)[0],
    value: any
  ) => {
    setWeeklyHours((prev) => {
      const updated = [...prev];
      (updated[index] as any)[field] = value;
      return updated;
    });
  };

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Business Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure your business profile, services, and working hours.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        {(
          [
            { id: "profile", label: "Business Profile", icon: Building2 },
            { id: "services", label: "Services", icon: Plus },
            { id: "hours", label: "Working Hours", icon: Clock },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`py-3 px-5 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 ${
              activeTab === id
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ── Profile Tab ── */}
      {activeTab === "profile" && (
        <div className="bg-white dark:bg-slate-900 border rounded-2xl p-6 shadow-sm">
          <h2 className="text-lg font-bold mb-5">Business Profile</h2>

          {profileMsg && (
            <div
              className={`mb-5 flex items-center gap-2 p-3 rounded-xl text-sm border ${
                profileMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900"
                  : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900"
              }`}
            >
              {profileMsg.type === "success" ? (
                <Check className="h-4 w-4 flex-shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
              )}
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Business Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, name: e.target.value })
                  }
                  placeholder="Elegance Salon & Spa"
                  className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Public URL Handle <span className="text-red-500">*</span>
                </label>
                <div className="flex">
                  <span className="px-3 py-2 bg-slate-100 dark:bg-slate-800 border border-r-0 rounded-l-xl text-xs text-muted-foreground font-mono select-none">
                    /b/
                  </span>
                  <input
                    type="text"
                    required
                    value={profileForm.slug}
                    onChange={(e) =>
                      setProfileForm({
                        ...profileForm,
                        slug: e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9-]/g, "-"),
                      })
                    }
                    placeholder="elegance-salon"
                    className="w-full px-3 py-2 border rounded-r-xl text-sm dark:bg-slate-800 dark:border-slate-700 font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Business Type
                </label>
                <select
                  value={profileForm.type}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, type: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="salon">Beauty & Hair Salon</option>
                  <option value="dentist">Dental & Medical Clinic</option>
                  <option value="consultant">Consulting & Advisory</option>
                  <option value="technology">Tech & Software Services</option>
                  <option value="fitness">Fitness & Wellness</option>
                  <option value="other">Other Business</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Timezone
                </label>
                <select
                  value={profileForm.timezone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, timezone: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">Eastern Time (ET)</option>
                  <option value="America/Chicago">Central Time (CT)</option>
                  <option value="America/Denver">Mountain Time (MT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PT)</option>
                  <option value="Europe/London">London (GMT)</option>
                  <option value="Europe/Paris">Paris (CET)</option>
                  <option value="Asia/Dubai">Dubai (GST)</option>
                  <option value="Asia/Riyadh">Riyadh (AST)</option>
                  <option value="Africa/Cairo">Cairo (EET)</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium mb-1">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={profileForm.description}
                  onChange={(e) =>
                    setProfileForm({
                      ...profileForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Describe your business to customers..."
                  className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Phone</label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, phone: e.target.value })
                  }
                  placeholder="+1 (555) 000-0000"
                  className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={profileForm.address}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, address: e.target.value })
                  }
                  placeholder="123 Main St, New York, NY"
                  className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={profileSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-sm transition-colors disabled:opacity-50 shadow-sm"
            >
              <Save className="h-4 w-4" />
              {profileSaving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </div>
      )}

      {/* ── Services Tab ── */}
      {activeTab === "services" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Services</h2>
              <p className="text-xs text-muted-foreground">
                Add the services your business offers to clients.
              </p>
            </div>
            <button
              onClick={() => setIsAddingService(!isAddingService)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Add Service
            </button>
          </div>

          {isAddingService && (
            <form
              onSubmit={handleCreateService}
              className="bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-900 rounded-2xl p-5 space-y-4"
            >
              <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-300">
                New Service
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">
                    Service Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={serviceForm.name}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, name: e.target.value })
                    }
                    placeholder="e.g. Haircut & Style, Dental Cleaning"
                    className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min={5}
                    step={5}
                    required
                    value={serviceForm.durationMinutes}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        durationMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    required
                    value={serviceForm.price}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        price: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium mb-1">
                    Description (optional)
                  </label>
                  <input
                    type="text"
                    value={serviceForm.description}
                    onChange={(e) =>
                      setServiceForm({
                        ...serviceForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="Brief description for customers..."
                    className="w-full px-3 py-2 border rounded-xl text-sm dark:bg-slate-800 dark:border-slate-700"
                  />
                </div>
              </div>
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setIsAddingService(false)}
                  className="px-4 py-2 border rounded-xl text-sm hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={serviceSaving}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-xl text-sm font-semibold disabled:opacity-50 hover:bg-indigo-700 transition-colors"
                >
                  {serviceSaving ? "Saving..." : "Save Service"}
                </button>
              </div>
            </form>
          )}

          {!services || services.length === 0 ? (
            <div className="text-center py-12 border-2 border-dashed rounded-2xl">
              <Building2 className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
              <p className="font-semibold text-sm">No services added yet</p>
              <p className="text-xs text-muted-foreground mt-1">
                Click "Add Service" to create your first offering.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((service: any) => (
                <div
                  key={service._id}
                  className="bg-white dark:bg-slate-900 border rounded-2xl p-5 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-base truncate">
                        {service.name}
                      </h3>
                      {service.description && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {service.description}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteService(service._id)}
                      className="ml-2 p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950 transition-colors flex-shrink-0"
                      title="Delete service"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between border-t pt-3 text-xs">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      {service.durationMinutes} min
                    </span>
                    <span className="font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                      ${service.price}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        service.active
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                      }`}
                    >
                      {service.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Working Hours Tab ── */}
      {activeTab === "hours" && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold">Weekly Working Hours</h2>
              <p className="text-xs text-muted-foreground">
                Set your availability schedule. Slot duration controls how booking
                time slots are split within your working hours.
              </p>
            </div>
            <button
              onClick={handleSaveHours}
              disabled={hoursSaving}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {hoursSaving ? "Saving..." : "Save Hours"}
            </button>
          </div>

          {hoursMsg && (
            <div
              className={`flex items-center gap-2 p-3 rounded-xl text-sm border ${
                hoursMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-900"
                  : "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-900"
              }`}
            >
              {hoursMsg.type === "success" ? (
                <Check className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              {hoursMsg.text}
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border rounded-2xl shadow-sm divide-y dark:divide-slate-800">
            {weeklyHours.map((day, idx) => (
              <div
                key={day.dayOfWeek}
                className="flex flex-col sm:flex-row sm:items-center gap-3 px-6 py-4"
              >
                {/* Day Toggle */}
                <div className="flex items-center gap-3 w-36 flex-shrink-0">
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!day.isClosed}
                      onChange={(e) =>
                        updateDay(idx, "isClosed", !e.target.checked)
                      }
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-200 peer-focus:ring-2 peer-focus:ring-indigo-500 dark:bg-slate-700 rounded-full peer peer-checked:after:translate-x-5 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600" />
                  </label>
                  <span className="text-sm font-semibold w-20">
                    {DAYS_OF_WEEK[day.dayOfWeek]}
                  </span>
                </div>

                {day.isClosed ? (
                  <span className="text-xs text-muted-foreground font-medium px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full">
                    Closed
                  </span>
                ) : (
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={day.startTime}
                        onChange={(e) =>
                          updateDay(idx, "startTime", e.target.value)
                        }
                        className="px-2 py-1.5 border rounded-lg text-xs dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <span className="text-xs text-muted-foreground">to</span>
                      <input
                        type="time"
                        value={day.endTime}
                        onChange={(e) =>
                          updateDay(idx, "endTime", e.target.value)
                        }
                        className="px-2 py-1.5 border rounded-lg text-xs dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-muted-foreground">Slot:</span>
                      <select
                        value={day.slotDurationMinutes}
                        onChange={(e) =>
                          updateDay(
                            idx,
                            "slotDurationMinutes",
                            Number(e.target.value)
                          )
                        }
                        className="px-2 py-1.5 border rounded-lg text-xs dark:bg-slate-800 dark:border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value={15}>15 min</option>
                        <option value={30}>30 min</option>
                        <option value={45}>45 min</option>
                        <option value={60}>60 min</option>
                        <option value={90}>90 min</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
