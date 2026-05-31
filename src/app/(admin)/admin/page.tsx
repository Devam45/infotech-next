import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/adapters/auth/supabase/ssr";

export default async function AdminPage() {
  const supabase = await createServerSupabaseClient();
  // getUser() verifies the JWT with Supabase's server — trusted identity.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="p-8">
      <h1 className="text-2xl font-semibold">Welcome, {user.email}</h1>
      <p className="text-muted-foreground">Admin dashboard placeholder — built in INF-047.</p>
    </main>
  );
}
