import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { emailOTP } from "better-auth/plugins";
import { createVibecodeSDK } from "@vibecodeapp/backend-sdk";
import { prisma } from "./prisma";
import { env, isEmailAllowed } from "./env";

const vibecode = createVibecodeSDK();

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "sqlite" }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BACKEND_URL,
  trustedOrigins: [
    "http://localhost:*",
    "http://127.0.0.1:*",
    "https://*.dev.vibecode.run",
    "https://*.vibecode.run",
    "https://*.vibecodeapp.com",
    "https://*.vibecode.dev",
    "https://vibecode.dev",
  ],
  plugins: [
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        if (type !== "sign-in") return;
        // Seules les adresses de ALLOWED_EMAILS reçoivent un code de connexion.
        // On ne signale pas l'erreur à l'appelant, pour ne pas révéler quelles adresses sont autorisées.
        if (!isEmailAllowed(email)) {
          console.warn(`Code de connexion refusé pour une adresse non autorisée.`);
          return;
        }
        await vibecode.email.sendOTP({
          to: email,
          code: String(otp),
          fromName: "PhoneTrack",
          lang: "fr",
        });
      },
    }),
  ],
  advanced: {
    trustedProxyHeaders: true,
    disableCSRFCheck: true,
    defaultCookieAttributes: {
      sameSite: "none",
      secure: true,
      partitioned: true,
    },
  },
});
