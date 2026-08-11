import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import ConvexClientProvider from "@/components/ConvexClientProvider";
import { ClerkProvider } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "VoiceBook SaaS — AI-Powered Multi-Tenant Booking Platform",
    template: "%s | VoiceBook SaaS",
  },
  description:
    "Empower your salon, clinic, or consulting business with automated scheduling and a real-time AI Voice booking assistant powered by Google Gemini.",
  keywords: ["booking", "AI voice agent", "SaaS", "salon booking", "appointment scheduling"],
  openGraph: {
    title: "VoiceBook SaaS",
    description: "Smart multi-tenant booking platform with AI Voice Agent",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn("font-sans antialiased", inter.variable, geistMono.variable)}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-background text-foreground">
        <ClerkProvider dynamic>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
