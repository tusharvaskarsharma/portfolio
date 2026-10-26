import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'
import type { Database } from '../types/database'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY

/**
 * Returns true if both Supabase URL and Publishable/Anon key are configured.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
    supabaseUrl.startsWith('http') &&
    !supabaseUrl.includes('your-project-id') &&
    supabaseAnonKey &&
    supabaseAnonKey.length > 10 &&
    !supabaseAnonKey.includes('your-supabase-')
  )
}

/**
 * Typed Supabase Client instance (singleton).
 * Null if environment variables are not yet provided.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured()
  ? createClient<Database>(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

/**
 * Throws a descriptive error if Supabase client is requested when unconfigured.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Please supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local'
    )
  }
  return supabase
}

/**
 * Verifies if the authenticated user has verified administrator privileges
 * by querying the server-controlled `admin_users` table through RLS.
 */
export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !supabase) return false
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle()

    if (error) {
      console.warn('Admin check error:', error.message)
      return false
    }

    return Boolean(data && data.user_id === user.id)
  } catch (err) {
    console.error('Failed to verify admin status:', err)
    return false
  }
}
