import { z } from "zod";

const envSchema = z.object({
  PORT: z.string().optional().default("3000"),
  NODE_ENV: z.string().optional(),
  DATABASE_URL: z.string().default("file:./prisma/dev.db"),
  BETTER_AUTH_SECRET: z.string().min(1, "BETTER_AUTH_SECRET is required"),
  BACKEND_URL: z.string().default("http://localhost:3000"),
  // Adresses e-mail autorisées à se connecter au CRM, séparées par des virgules.
  // Exemple : "fahel@maoretech.fr,associe@maoretech.fr"
  // Vide = personne ne peut se connecter (sécurité par défaut).
  ALLOWED_EMAILS: z.string().optional().default(""),
});

function validateEnv() {
  try {
    const parsed = envSchema.parse(process.env);
    console.log("✅ Environment variables validated successfully");
    return parsed;
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error("❌ Environment variable validation failed:");
      error.issues.forEach((err: any) => {
        console.error(`  - ${err.path.join(".")}: ${err.message}`);
      });
      process.exit(1);
    }
    throw error;
  }
}

export const env = validateEnv();

const allowedEmails = new Set(
  env.ALLOWED_EMAILS.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

if (allowedEmails.size === 0) {
  console.warn("⚠️  ALLOWED_EMAILS est vide : aucune connexion au CRM ne sera acceptée.");
}

export function isEmailAllowed(email: string | null | undefined): boolean {
  return !!email && allowedEmails.has(email.trim().toLowerCase());
}
export type Env = z.infer<typeof envSchema>;

declare global {
  namespace NodeJS {
    interface ProcessEnv extends z.infer<typeof envSchema> {}
  }
}
