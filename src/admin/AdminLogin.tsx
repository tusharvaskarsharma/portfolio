import { useState, type FormEvent } from 'react'
import { useAuth } from '../context/AuthContext'

interface AdminLoginProps {
  onSuccess?: () => void
}

type LoginMode = 'login' | 'reset-request' | 'reset-update'

export function AdminLogin({ onSuccess }: AdminLoginProps = {}) {
  const { signIn, requestPasswordReset, updatePassword, isConfigured, error, clearError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [localMessage, setLocalMessage] = useState<{ type: 'error' | 'success' | 'warning'; text: string } | null>(null)

  // Mode: 'login' | 'reset-request' | 'reset-update'
  const isRecoveryMode = typeof window !== 'undefined' && window.location.search.includes('mode=reset')
  const [mode, setMode] = useState<LoginMode>(isRecoveryMode ? 'reset-update' : 'login')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    clearError()
    setLocalMessage(null)

    if (!email.trim() && mode !== 'reset-update') {
      setLocalMessage({ type: 'error', text: 'Please enter your administrator email.' })
      return
    }

    if (!password && mode !== 'reset-request') {
      setLocalMessage({ type: 'error', text: 'Please enter your password.' })
      return
    }

    setIsSubmitting(true)

    try {
      if (mode === 'login') {
        const result = await signIn(email, password)
        if (result.error) {
          setLocalMessage({ type: 'error', text: result.error.message })
        } else if (result.isAdmin) {
          onSuccess?.()
        }
      } else if (mode === 'reset-request') {
        const result = await requestPasswordReset(email)
        if (result.error) {
          setLocalMessage({ type: 'error', text: result.error.message })
        } else {
          setLocalMessage({
            type: 'success',
            text: 'Password reset link sent! Check your inbox to complete the password update.',
          })
        }
      } else if (mode === 'reset-update') {
        const result = await updatePassword(password)
        if (result.error) {
          setLocalMessage({ type: 'error', text: result.error.message })
        } else {
          setLocalMessage({
            type: 'success',
            text: 'Password updated successfully! You can now sign in with your new password.',
          })
          setMode('login')
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="admin-login-screen">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-brand-icon">✦</div>
          <h1>Portfolio CMS</h1>
          <p>
            {mode === 'reset-request'
              ? 'Password Recovery'
              : mode === 'reset-update'
              ? 'Set New Password'
              : 'Administrator Sign In'}
          </p>
        </div>

        {!isConfigured && (
          <div className="admin-alert warning">
            <strong>Supabase Not Configured</strong>
            <p style={{ margin: '6px 0 0', fontSize: '12px' }}>
              Please set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
              <code>.env.local</code> to connect your database.
            </p>
          </div>
        )}

        {(localMessage || error) && (
          <div className={`admin-alert ${localMessage?.type || 'error'}`}>
            {localMessage?.text || error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="admin-login-form">
          {mode !== 'reset-update' && (
            <div className="admin-form-group">
              <label htmlFor="admin-email">Admin Email</label>
              <input
                id="admin-email"
                type="email"
                className="admin-input"
                placeholder="your.email@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                disabled={isSubmitting}
              />
            </div>
          )}

          {mode !== 'reset-request' && (
            <div className="admin-form-group">
              <label htmlFor="admin-password">
                {mode === 'reset-update' ? 'New Password' : 'Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                className="admin-input"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'reset-update' ? 'new-password' : 'current-password'}
                required
                disabled={isSubmitting}
              />
            </div>
          )}

          <div style={{ marginTop: '24px' }}>
            <button
              type="submit"
              className="admin-btn admin-btn-primary"
              style={{ width: '100%' }}
              disabled={isSubmitting || !isConfigured}
            >
              {isSubmitting
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In to Dashboard'
                : mode === 'reset-request'
                ? 'Send Password Reset Email'
                : 'Update Password & Sign In'}
            </button>
          </div>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '20px', fontSize: '13px' }}>
          {mode === 'login' ? (
            <button
              type="button"
              style={{ background: 'none', border: 0, color: 'var(--admin-accent)', cursor: 'pointer', padding: 0 }}
              onClick={() => {
                setLocalMessage(null)
                setMode('reset-request')
              }}
            >
              Forgot password?
            </button>
          ) : (
            <button
              type="button"
              style={{ background: 'none', border: 0, color: 'var(--admin-accent)', cursor: 'pointer', padding: 0 }}
              onClick={() => {
                setLocalMessage(null)
                setMode('login')
              }}
            >
              ← Back to Sign In
            </button>
          )}

          <a
            href="/"
            style={{ color: 'var(--admin-text-muted)', textDecoration: 'none' }}
          >
            ← View Portfolio
          </a>
        </div>
      </div>
    </div>
  )
}
export default AdminLogin
