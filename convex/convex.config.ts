import { defineApp } from "convex/server";

// No external components required.
// Stripe webhooks are handled manually via convex/http.ts using the Stripe REST API.
const app = defineApp();

export default app;
