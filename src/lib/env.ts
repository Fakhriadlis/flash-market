export function hasSupabaseEnv(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function hasDatabaseEnv(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function isAppConfigured(): boolean {
  return hasSupabaseEnv() && hasDatabaseEnv();
}
