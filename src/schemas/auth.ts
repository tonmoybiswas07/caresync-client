import { z } from "zod";

/**
 * Client-side auth form schemas that mirror the backend validation rules in
 * `server/src/modules/auth/auth.validation.ts`.
 *
 * These schemas are the shared validation contract for the login and patient
 * registration forms.
 */

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_REQUIREMENTS_HINT = `Use ${PASSWORD_MIN_LENGTH}–${PASSWORD_MAX_LENGTH} characters with uppercase, lowercase, a number, and a special character.`;
const NAME_MAX_LENGTH = 100;
const EMAIL_MAX_LENGTH = 254;

/**
 * Mirrors `EMAIL_REGEX` in `server/src/modules/auth/auth.validation.ts` so a
 * value accepted by the form is never rejected by the API for its format (and
 * vice versa).
 */
const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, { error: "Email address is required." })
  .max(EMAIL_MAX_LENGTH, { error: "Email must be at most 254 characters." })
  .regex(EMAIL_PATTERN, { error: "Enter a valid email address." });

const loginPasswordField = z
  .string()
  .min(1, { error: "Password is required." })
  .max(PASSWORD_MAX_LENGTH, {
    error: `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`,
  });

const registerPasswordField = z
  .string()
  .min(1, { error: "Password is required." })
  .min(PASSWORD_MIN_LENGTH, {
    error: `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`,
  })
  .max(PASSWORD_MAX_LENGTH, {
    error: `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`,
  })
  .regex(/[a-z]/, { error: "Password must include a lowercase letter." })
  .regex(/[A-Z]/, { error: "Password must include an uppercase letter." })
  .regex(/[0-9]/, { error: "Password must include a number." })
  .regex(/[^A-Za-z0-9\s]/, { error: "Password must include a special character." });

export const loginSchema = z.object({
  email: emailField,
  password: loginPasswordField,
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, { error: "Name is required." })
      .max(NAME_MAX_LENGTH, { error: `Name must be at most ${NAME_MAX_LENGTH} characters.` }),
    email: emailField,
    password: registerPasswordField,
    /**
     * Confirmation is a client-only field: it is validated here and never sent
     * to `POST /auth/register`, which accepts only `{ name, email, password }`.
     */
    confirmPassword: z.string().min(1, { error: "Please confirm your password." }),
  })
  .refine((values) => values.confirmPassword === values.password, {
    path: ["confirmPassword"],
    error: "Passwords do not match.",
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;
