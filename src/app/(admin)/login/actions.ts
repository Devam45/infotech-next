"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";
import { logger } from "@/lib/logger";

/** Shape returned to useFormState in the login page for inline error display. */
export interface LoginFormState {
  error: string | null;
}

const LoginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export async function loginAction(
  _prev: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error) {
    // Deliberately generic message — don't leak whether the email exists.
    logger.warn("[loginAction] sign-in failed", { reason: error.message });
    return { error: "Invalid email or password" };
  }

  // Force layouts to re-evaluate now that the user is authenticated, then
  // hand off to the admin dashboard.
  revalidatePath("/", "layout");
  redirect("/admin");
}
