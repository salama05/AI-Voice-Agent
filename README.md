# VoiceBook SaaS

A modern, multi-tenant booking platform for service-based businesses — beauty salons, dental & medical clinics, tech consultancies, fitness studios, and more — featuring an AI-powered voice booking assistant driven by **Google Gemini**.

Real-time availability calculation, organization/identity management via **Clerk**, a reactive backend on **Convex**, and subscription billing through **Stripe**.

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js) ![TypeScript](https://img.shields.io/badge/TypeScript-blue?logo=typescript) ![Convex](https://img.shields.io/badge/Convex-1.43-orange) ![Clerk](https://img.shields.io/badge/Auth-Clerk-6C47FF) ![Stripe](https://img.shields.io/badge/Billing-Stripe-635BFF?logo=stripe) ![Gemini](https://img.shields.io/badge/AI-Gemini%202.0%20Flash-4285F4?logo=google)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Environment Setup](#environment-setup)
- [Webhooks](#webhooks)
- [Getting Started](#getting-started)
- [Type Checking & Build](#type-checking--build)

## Overview

VoiceBook SaaS lets service businesses run their entire booking operation — from public booking pages to real-time scheduling to subscription billing — while giving their customers a natural, screen-free way to book appointments by simply talking to an AI voice agent.

## Key Features

### For Business Owners (Multi-Tenant B2B)

- **Organization workspaces** — fully isolated profiles per business, managed through Clerk Organizations
- **Custom services & pricing** — define services with duration, price, and description
- **Weekly schedule setup** — configure working hours per day (Sun–Sat) with adjustable slot lengths (15/30/45/60/90 min)
- **Public booking link** (`/b/[orgSlug]`) — a dedicated, shareable booking page per business
- **Real-time bookings dashboard** — view, filter, and track customer bookings live
- **Stripe subscription tiers**
  - **Free** — web booking engine, service customization, working-hours setup
  - **Pro ($29/mo)** — unlocks the AI voice booking agent (Google Gemini)

### For End Users / Customers

- **Business marketplace** — browse, search, and filter trusted businesses by category on the homepage
- **No-login booking** — pick a service, date, and available time, and book instantly
- **Interactive voice booking** — speak naturally with the AI agent to book an appointment, no screen needed
- **"My Bookings" dashboard** (`/my-bookings`) — track, review, or cancel appointments across every business in one place

### AI Voice Engine (Google Gemini)

- **Real-time conversation** — natural, multi-turn voice interaction in the browser via the Web Speech API and Gemini 2.0 Flash
- **Live availability checks** — matches requested times against Convex in real time before confirming
- **Direct Convex sync** — automatically parses structured booking data (service, date, time, customer info) and writes the appointment straight to the database

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend framework | Next.js 16 (App Router) | React 19, server/client components, TypeScript |
| Styling & UI | Tailwind CSS v4, Lucide Icons | Responsive UI with light/dark mode |
| Backend & database | Convex 1.43 | Real-time, reactive cloud database & functions |
| Auth & organizations | Clerk (`@clerk/nextjs`) | Multi-tenant org switching, JWT templates, RBAC |
| Billing | Stripe REST API | Subscription checkout sessions & automated webhooks |
| AI engine | Google Gemini 2.0 Flash (`@google/genai`) | Multi-turn interactive voice booking assistant |
| Voice processing | Web Speech API | Client-side speech-to-text (STT) and text-to-speech (TTS) |

## Project Structure

```
ai_voice_saas/
├── app/
│   ├── page.tsx                    # Marketplace homepage & business search
│   ├── layout.tsx                  # Root layout — fonts & providers
│   ├── middleware.ts               # Route protection (Clerk auth guard)
│   ├── my-bookings/
│   │   └── page.tsx                # Customer bookings dashboard
│   ├── b/[orgSlug]/
│   │   └── page.tsx                # Public booking page per business
│   └── dashboard/
│       ├── layout.tsx              # Business dashboard guard & org setup
│       ├── page.tsx                # Workspace overview & appointments
│       ├── settings/
│       │   └── page.tsx            # Profile, services & working hours settings
│       └── billing/
│           └── page.tsx            # Plan comparison & Pro upgrade (Stripe)
├── components/
│   ├── Navbar.tsx                  # Main nav & organization switcher
│   ├── ConvexClientProvider.tsx    # Convex + Clerk provider integration
│   └── voice/
│       └── VoiceBookingModal.tsx   # Interactive voice booking modal (Gemini)
├── convex/
│   ├── schema.ts                   # DB schema (orgs, services, availability, bookings)
│   ├── organizations.ts            # Organization management & marketplace queries
│   ├── services.ts                 # CRUD for services
│   ├── availability.ts             # Weekly schedules & slot-availability logic
│   ├── bookings.ts                 # Booking management & "My Bookings" queries
│   ├── billing.ts                  # Stripe checkout session actions
│   ├── aiVoice.ts                  # Gemini voice actions & slot parser
│   ├── http.ts                     # Stripe & Clerk webhook endpoints
│   └── auth.config.ts              # Clerk JWT provider config
├── .env.local                      # Local environment variables (Next.js)
└── package.json
```

## Environment Setup

### 1. `.env.local` (Next.js frontend)

Create a `.env.local` file at the project root:

```bash
# ─── Convex ──────────────────────────────────────────────
CONVEX_DEPLOYMENT=dev:your-deployment-name
NEXT_PUBLIC_CONVEX_URL=https://your-deployment.convex.cloud
NEXT_PUBLIC_CONVEX_SITE_URL=https://your-deployment.convex.site

# ─── Clerk ───────────────────────────────────────────────
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# ─── Stripe (test mode) ─────────────────────────────────
NEXT_PUBLIC_STRIPE_PRO_PRICE_ID=price_...

# ─── App URL ─────────────────────────────────────────────
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 2. Convex Dashboard environment variables

⚠️ Add these under **Convex Dashboard → Settings → Environment Variables**:

| Variable | Description |
|---|---|
| `CLERK_JWT_ISSUER_DOMAIN` | From Clerk Dashboard → JWT Templates → Convex → Issuer URL |
| `CLERK_WEBHOOK_SECRET` | Clerk webhook signing secret (`whsec_...`) |
| `STRIPE_SECRET_KEY` | Stripe test secret key (`sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret (`whsec_...`) |
| `GEMINI_API_KEY` | API key from Google AI Studio (`AIzaSy...`) |

## Webhooks

### Stripe

- **URL:** `https://<YOUR_CONVEX_SITE_URL>/stripe/webhook`
- **Events:** `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`

### Clerk

- **URL:** `https://<YOUR_CONVEX_SITE_URL>/clerk/webhook`
- **Events:** `organization.created`, `organization.updated`, `organization.deleted`

## Getting Started

**Prerequisites:** Node.js v18+, npm/yarn/pnpm, Convex CLI

```bash
# 1. Clone the repository
git clone https://github.com/salama05/AI-Voice-Agent.git
cd AI-Voice-Agent

# 2. Install dependencies
npm install

# 3. Initialize the Convex backend
npx convex dev

# 4. Run the dev server
npm run dev
```
