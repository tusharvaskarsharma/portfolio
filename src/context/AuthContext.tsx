import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'
import type { User, Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured, checkIsAdmin } from '../lib/supabase'

interface AuthContextType {
  user: User | null
  session: Session | null
  isAdmin: boolean
  isLoading: boolean
  isConfigured: boolean
  error: string | null
  signIn: (email: string, password: string) => Promise<{ error: Error | null; isAdmin?: boolean }>
  signUp: (email: string, password: string) => Promise<{ error: Error | null; user?: User | null }>
  signOut: () => Promise<void>
  refreshAdminStatus: () => Promise<boolean>
  requestPasswordReset: (email: string) => Promise<{ error: Error | null }>
  updatePassword: (newPassword: string) => Promise<{ error: Error | null }>
  clearError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const isConfigured = isSupabaseConfigured()
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const clearError = useCallback(() => setError(null), [])

  // Initialize session and subscribe to auth state changes
  useEffect(() => {
    if (!isConfigured || !supabase) {
      setIsLoading(false)
      return
    }

    let isMounted = true

    async function initSession() {
      try {
        const { data, error: sessionError } = await supabase!.auth.getSession()
        if (sessionError) throw sessionError

        if (isMounted) {
          const currentSession = data.session
          setSession(currentSession)
          setUser(currentSession?.user ?? null)

          if (currentSession?.user) {
            const adminStatus = await checkIsAdmin(currentSession.user)
            if (isMounted) setIsAdmin(adminStatus)
          } else {
            setIsAdmin(false)
          }
        }
      } catch (err: unknown) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Session initialization error')
        }
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    initSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      if (!isMounted) return
      setSession(newSession)
      setUser(newSession?.user ?? null)

      if (newSession?.user) {
        const adminStatus = await checkIsAdmin(newSession.user)
        if (isMounted) setIsAdmin(adminStatus)
      } else {
        setIsAdmin(false)
      }
      setIsLoading(false)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [isConfigured])

  // Email / Password Login
  const signIn = useCallback(
    async (email: string, password: string) => {
      clearError()
      if (!isConfigured || !supabase) {
        const err = new Error('Supabase is not configured. Please supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.')
        setError(err.message)
        return { error: err }
      }

      setIsLoading(true)
      try {
        const { data, error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })

        if (signInError) throw signInError

        const adminStatus = await checkIsAdmin(data.user)
        setIsAdmin(adminStatus)
        setUser(data.user)
        setSession(data.session)

        return { error: null, isAdmin: adminStatus }
      } catch (err: unknown) {
        const errorObj = err instanceof Error ? err : new Error('Login failed')
        setError(errorObj.message)
        return { error: errorObj }
      } finally {
        setIsLoading(false)
      }
    },
    [isConfigured, clearError]
  )

  // Account Registration / First Time Setup
  const signUp = useCallback(
    async (email: string, password: string) => {
      clearError()
      if (!isConfigured || !supabase) {
        const err = new Error('Supabase is not configured.')
        setError(err.message)
        return { error: err }
      }

      setIsLoading(true)
      try {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        })

        if (signUpError) throw signUpError

        if (data.user) {
          const adminStatus = await checkIsAdmin(data.user)
          setIsAdmin(adminStatus)
          setUser(data.user)
          setSession(data.session)
        }

        return { error: null, user: data.user }
      } catch (err: unknown) {
        const errorObj = err instanceof Error ? err : new Error('Account creation failed')
        setError(errorObj.message)
        return { error: errorObj }
      } finally {
        setIsLoading(false)
      }
    },
    [isConfigured, clearError]
  )

  // Refresh Admin Status
  const refreshAdminStatus = useCallback(async (): Promise<boolean> => {
    if (!user || !supabase) return false
    setIsLoading(true)
    try {
      const status = await checkIsAdmin(user)
      setIsAdmin(status)
      return status
    } finally {
      setIsLoading(false)
    }
  }, [user])

  // Logout
  const signOut = useCallback(async () => {
    clearError()
    if (!supabase) return
    setIsLoading(true)
    try {
      await supabase.auth.signOut()
      setUser(null)
      setSession(null)
      setIsAdmin(false)
    } catch (err: unknown) {
      console.warn('Sign out error:', err)
    } finally {
      setIsLoading(false)
    }
  }, [clearError])

  // Password reset request email
  const requestPasswordReset = useCallback(
    async (email: string) => {
      clearError()
      if (!isConfigured || !supabase) {
        return { error: new Error('Supabase is not configured.') }
      }

      try {
        const redirectUrl = `${window.location.origin}/iamadmin?mode=reset`
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: redirectUrl,
        })
        if (resetErr) throw resetErr
        return { error: null }
      } catch (err: unknown) {
        const errorObj = err instanceof Error ? err : new Error('Failed to send reset email')
        setError(errorObj.message)
        return { error: errorObj }
      }
    },
    [isConfigured, clearError]
  )

  // Update password
  const updatePassword = useCallback(
    async (newPassword: string) => {
      clearError()
      if (!isConfigured || !supabase) {
        return { error: new Error('Supabase is not configured.') }
      }

      try {
        const { error: updateErr } = await supabase.auth.updateUser({
          password: newPassword,
        })
        if (updateErr) throw updateErr
        return { error: null }
      } catch (err: unknown) {
        const errorObj = err instanceof Error ? err : new Error('Failed to update password')
        setError(errorObj.message)
        return { error: errorObj }
      }
    },
    [isConfigured, clearError]
  )

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        isAdmin,
        isLoading,
        isConfigured,
        error,
        signIn,
        signUp,
        signOut,
        refreshAdminStatus,
        requestPasswordReset,
        updatePassword,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
