import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  // deno-lint-ignore no-node-globals
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // deno-lint-ignore no-node-globals
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Supabase environment variables are missing.");
  }

  return createBrowserClient(url, key);
}
