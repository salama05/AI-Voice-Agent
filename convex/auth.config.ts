import { AuthConfig } from "convex/server";

if (!process.env.CLERK_JWT_ISSUER_DOMAIN) {
  console.warn(
    "[Convex Auth] CLERK_JWT_ISSUER_DOMAIN is not set. " +
    "Go to Clerk Dashboard → Configure → JWT Templates → Convex → copy the Issuer URL, " +
    "then add it to Convex env vars as CLERK_JWT_ISSUER_DOMAIN."
  );
}

export default {
  providers: [
    {
      domain: process.env.CLERK_JWT_ISSUER_DOMAIN!,
      applicationID: "convex",
    },
  ],
} satisfies AuthConfig;
