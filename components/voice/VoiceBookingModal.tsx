"use client";

import { useState, useEffect, useRef } from "react";
import { useAction, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useUser } from "@clerk/nextjs";
import {
  Mic,
  MicOff,
  Sparkles,
  X,
  CheckCircle2,
  Loader2,
  Calendar as CalendarIcon,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

interface ServiceItem {
  _id: Id<"services">;
  name: string;
  durationMinutes: number;
  price: number;
  description?: string;
}

interface Message {
  sender: "ai" | "user";
  text: string;
}

interface VoiceBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  orgId: string;
  orgName: string;
  services: ServiceItem[];
}

export default function VoiceBookingModal({
  isOpen,
  onClose,
  orgId,
  orgName,
  services,
}: VoiceBookingModalProps) {
  const { user } = useUser();
  const generateAiReply = useAction(api.aiVoice.generateVoiceBookingResponse);
  const createBooking = useMutation(api.bookings.createBooking);

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationHistory, setConversationHistory] = useState<
    { role: "user" | "model"; text: string }[]
  >([]);

  const [bookingData, setBookingData] = useState({
    serviceId: (services[0]?._id ?? "") as Id<"services"> | "",
    customerName: user?.fullName || user?.firstName || "",
    customerEmail: user?.primaryEmailAddress?.emailAddress || "",
    customerPhone: user?.primaryPhoneNumber?.phoneNumber || "",
    date: new Date().toISOString().split("T")[0],
    startTime: "10:00",
  });

  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [createdBookingId, setCreatedBookingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Sync user info if loaded later
  useEffect(() => {
    if (user) {
      setBookingData((prev) => ({
        ...prev,
        customerName: prev.customerName || user.fullName || user.firstName || "",
        customerEmail: prev.customerEmail || user.primaryEmailAddress?.emailAddress || "",
        customerPhone: prev.customerPhone || user.primaryPhoneNumber?.phoneNumber || "",
      }));
    }
  }, [user]);

  // Auto-scroll conversation
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Initialize on modal open
  useEffect(() => {
    if (!isOpen) return;

    setBookingSuccess(false);
    setCreatedBookingId(null);
    setError("");

    const greeting = `Hello! Welcome to ${orgName}. I'm your AI Voice Booking Assistant. Which service would you like to book today?`;
    setMessages([{ sender: "ai", text: greeting }]);
    setConversationHistory([{ role: "model", text: greeting }]);
    speakText(greeting);

    // Setup Web Speech API
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = "en-US";

      recognition.onresult = (event: any) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          interim += event.results[i][0].transcript;
        }
        setTranscript(interim);
      };

      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);
      recognitionRef.current = recognition;
    }

    return () => {
      window.speechSynthesis?.cancel();
      recognitionRef.current?.abort();
    };
  }, [isOpen, orgName]);

  const speakText = (text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.05;
    utterance.pitch = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (!recognitionRef.current) {
      setError(
        "Speech recognition is not supported in your browser. Please type your message below."
      );
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      setTranscript("");
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const handleSendMessage = async (text: string) => {
    const userText = text.trim();
    if (!userText || isProcessing) return;

    const userMsg: Message = { sender: "user", text: userText };
    setMessages((prev) => [...prev, userMsg]);
    setTranscript("");
    setIsProcessing(true);
    setError("");

    const newHistory: { role: "user" | "model"; text: string }[] = [
      ...conversationHistory,
      { role: "user", text: userText },
    ];

    try {
      const res = await generateAiReply({
        orgId,
        userPrompt: userText,
        selectedServiceId: bookingData.serviceId
          ? (bookingData.serviceId as Id<"services">)
          : undefined,
        selectedDate: bookingData.date || undefined,
        conversationHistory: newHistory,
      });

      const aiMsg: Message = { sender: "ai", text: res.aiReply };
      setMessages((prev) => [...prev, aiMsg]);
      speakText(res.aiReply);

      // Update history
      setConversationHistory([
        ...newHistory,
        { role: "model", text: res.aiReply },
      ]);

      // If Gemini extracted booking parameters, update client form state dynamically
      if (res.extractedBooking) {
        const ext = res.extractedBooking;
        setBookingData((prev) => {
          // Try matching service name or ID
          let matchedServiceId = prev.serviceId;
          if (ext.serviceId) {
            const found = services.find((s) => s._id === ext.serviceId);
            if (found) matchedServiceId = found._id;
          }

          return {
            ...prev,
            serviceId: matchedServiceId,
            date: ext.date || prev.date,
            startTime: ext.startTime || prev.startTime,
            customerName: ext.customerName || prev.customerName,
            customerEmail: ext.customerEmail || prev.customerEmail,
            customerPhone: ext.customerPhone || prev.customerPhone,
          };
        });

        // Auto-save to Convex DB if Gemini detects complete confirmation
        if (ext.isReadyToBook) {
          await executeConvexBooking({
            serviceId: ext.serviceId || bookingData.serviceId,
            date: ext.date || bookingData.date,
            startTime: ext.startTime || bookingData.startTime,
            customerName: ext.customerName || bookingData.customerName,
            customerEmail: ext.customerEmail || bookingData.customerEmail,
            customerPhone: ext.customerPhone || bookingData.customerPhone,
          });
        }
      }
    } catch (err: any) {
      const errMsg = err.message || "Something went wrong. Please try again.";
      setError(errMsg);
      setMessages((prev) => [
        ...prev,
        { sender: "ai", text: `Sorry, I encountered an error: ${errMsg}` },
      ]);
    } finally {
      setIsProcessing(false);
    }
  };

  const executeConvexBooking = async (overrideData?: any) => {
    const dataToBook = {
      serviceId: overrideData?.serviceId || bookingData.serviceId,
      date: overrideData?.date || bookingData.date,
      startTime: overrideData?.startTime || bookingData.startTime,
      customerName: overrideData?.customerName || bookingData.customerName,
      customerEmail: overrideData?.customerEmail || bookingData.customerEmail || "noreply@voicebook.app",
      customerPhone: overrideData?.customerPhone || bookingData.customerPhone,
    };

    if (
      !dataToBook.serviceId ||
      !dataToBook.customerName ||
      !dataToBook.customerPhone ||
      !dataToBook.date ||
      !dataToBook.startTime
    ) {
      setError(
        "Please complete Service, Date, Time, Name, and Phone details below before confirming."
      );
      return;
    }

    setIsProcessing(true);
    setError("");

    try {
      const bookingId = await createBooking({
        orgId,
        serviceId: dataToBook.serviceId as Id<"services">,
        customerName: dataToBook.customerName,
        customerEmail: dataToBook.customerEmail,
        customerPhone: dataToBook.customerPhone,
        date: dataToBook.date,
        startTime: dataToBook.startTime,
        bookedVia: "ai_voice",
      });

      setCreatedBookingId(bookingId as string);
      setBookingSuccess(true);
      speakText(
        `Your booking has been saved directly to Convex for ${dataToBook.date} at ${dataToBook.startTime}.`
      );
    } catch (err: any) {
      setError(err.message || "Failed to save booking to Convex. Please try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-lg w-full shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b dark:border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">AI Voice Booking Agent</h3>
              <p className="text-xs text-muted-foreground">{orgName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-muted-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Booking Success View */}
        {bookingSuccess ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-6 py-10 space-y-5">
            <div className="p-5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-12 w-12" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xl font-extrabold">Appointment Saved!</h4>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                ✓ Recorded directly in Convex Database
              </p>
            </div>

            <p className="text-sm text-muted-foreground max-w-xs leading-relaxed">
              Your appointment with <strong>{orgName}</strong> is reserved for{" "}
              <strong>{bookingData.date}</strong> at{" "}
              <strong>{bookingData.startTime}</strong>.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-2 w-full max-w-xs">
              <Link
                href="/my-bookings"
                onClick={onClose}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors shadow-sm"
              >
                <CalendarIcon className="h-4 w-4" />
                View My Bookings
              </Link>

              <button
                onClick={onClose}
                className="py-3 px-5 border rounded-xl text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Conversation Window */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-slate-50/50 dark:bg-slate-950/40">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.sender === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-indigo-600 text-white rounded-br-sm"
                        : "bg-white dark:bg-slate-900 border dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-bl-sm shadow-sm"
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {isProcessing && (
                <div className="flex justify-start">
                  <div className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2 text-sm text-muted-foreground shadow-sm">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                    AI Agent is speaking...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Error Message */}
            {error && (
              <div className="mx-4 mt-2 p-3 bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900 rounded-xl text-xs">
                {error}
              </div>
            )}

            {/* Voice Mic Button & Transcript */}
            <div className="px-6 py-4 border-t dark:border-slate-800 flex flex-col items-center gap-3 flex-shrink-0">
              <button
                onClick={toggleListening}
                className={`p-5 rounded-full shadow-lg transition-all duration-200 ${
                  isListening
                    ? "bg-red-500 text-white ring-4 ring-red-200 dark:ring-red-900 scale-110"
                    : "bg-gradient-to-br from-violet-600 to-indigo-600 text-white hover:scale-105"
                }`}
              >
                {isListening ? (
                  <MicOff className="h-6 w-6" />
                ) : (
                  <Mic className="h-6 w-6" />
                )}
              </button>

              <p className="text-xs text-muted-foreground">
                {isListening
                  ? "Listening... Click to stop"
                  : "Click microphone to speak"}
              </p>

              {transcript && (
                <div className="w-full flex items-center gap-2">
                  <p className="flex-1 text-xs italic text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-3 py-2 rounded-lg font-mono">
                    "{transcript}"
                  </p>
                  <button
                    onClick={() => handleSendMessage(transcript)}
                    disabled={isProcessing}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
                  >
                    Send
                  </button>
                </div>
              )}
            </div>

            {/* Live Interactive Booking Form & Direct Convex Execution */}
            <div className="border-t dark:border-slate-800 px-6 py-4 space-y-3 flex-shrink-0 bg-slate-50/80 dark:bg-slate-950/60">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Booking Details (Convex DB Sync)
                </h5>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                  Auto-populated by AI
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <label className="block text-muted-foreground mb-0.5">
                    Service
                  </label>
                  <select
                    value={bookingData.serviceId}
                    onChange={(e) =>
                      setBookingData({
                        ...bookingData,
                        serviceId: e.target.value as Id<"services">,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700 text-xs"
                  >
                    {services.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} (${s.price})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-muted-foreground mb-0.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={bookingData.date}
                    min={new Date().toISOString().split("T")[0]}
                    onChange={(e) =>
                      setBookingData({ ...bookingData, date: e.target.value })
                    }
                    className="w-full px-2 py-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-muted-foreground mb-0.5">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={bookingData.startTime}
                    onChange={(e) =>
                      setBookingData({
                        ...bookingData,
                        startTime: e.target.value,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-muted-foreground mb-0.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="Jane Doe"
                    value={bookingData.customerName}
                    onChange={(e) =>
                      setBookingData({
                        ...bookingData,
                        customerName: e.target.value,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-muted-foreground mb-0.5">
                    Phone
                  </label>
                  <input
                    type="tel"
                    placeholder="+1 555 000 0000"
                    value={bookingData.customerPhone}
                    onChange={(e) =>
                      setBookingData({
                        ...bookingData,
                        customerPhone: e.target.value,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-muted-foreground mb-0.5">
                    Email
                  </label>
                  <input
                    type="email"
                    placeholder="jane@example.com"
                    value={bookingData.customerEmail}
                    onChange={(e) =>
                      setBookingData({
                        ...bookingData,
                        customerEmail: e.target.value,
                      })
                    }
                    className="w-full px-2 py-1.5 border rounded-lg dark:bg-slate-800 dark:border-slate-700 text-xs"
                  />
                </div>
              </div>

              <button
                onClick={() => executeConvexBooking()}
                disabled={isProcessing}
                className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 text-white font-bold text-xs rounded-xl transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving to Convex Database...
                  </>
                ) : (
                  <>
                    Save Booking to Convex DB
                    <ArrowRight className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
