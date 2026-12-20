import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once at first import.
 * Failing fast here beats a confusing runtime error deep inside a request.
 */
const schema = z.object({
  DATABASE_URL: z.string().url(),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters (openssl rand -base64 32)"),
  ALLOW_SIGNUP: z
    .enum(["true", "false"])
    .default("true")
    .transform((v) => v === "true"),
  DEFAULT_TIMEZONE: z.string().default("Asia/Kolkata"),
  /** Optional. Without it the how-to panel shows a YouTube search link instead of a video. */
  YOUTUBE_API_KEY: z
    .string()
    .optional()
    .transform((v) => v || undefined), // "" (blank in .env or compose) means not set
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Invalid environment variables:\n${issues}\nSee .env.example.`);
}

export const env = parsed.data;
