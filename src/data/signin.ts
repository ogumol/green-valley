import type { SupabaseClient } from "@supabase/supabase-js";
/** An existing unverified account must confirm its address before normal OTP sign-in. */
export async function requestSignIn(
  client: SupabaseClient,
  email: string,
  emailRedirectTo: string,
) {
  const result = await client.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo },
  });
  if (result.error?.code === "signup_disabled") {
    return client.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo },
    });
  }
  return result;
}
