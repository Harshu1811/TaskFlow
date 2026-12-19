import { useState } from 'react'
import { ArrowRight, Check, CheckSquare, Eye, EyeOff, LoaderCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import useAuth from '../context/useAuth'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    const normalizedEmail = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (!password) {
      setError('Enter your password.')
      return
    }

    setSubmitting(true)
    try {
      await login({ email: normalizedEmail, password })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to sign in right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-screen">
      <aside className="auth-aside">
        <Link className="brand" to="/login">
          <span className="brand-mark"><CheckSquare size={19} /></span>
          <span>TaskFlow</span>
        </Link>
        <div className="auth-aside-copy">
          <span className="auth-proof"><Check size={15} /> A clearer way to work together</span>
          <h1>Make good work happen.</h1>
          <p>Bring your projects, people, and daily tasks together in one thoughtful workspace.</p>
        </div>
        <p className="auth-footnote">Plan with clarity. Deliver with confidence.</p>
      </aside>

      <section className="auth-main">
        <div className="auth-card">
          <h2>Welcome back</h2>
          <p className="auth-subtitle">Sign in to pick up where your team left off.</p>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="password-field">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}

            <button type="submit" className="primary-button" disabled={submitting}>
              {submitting ? <LoaderCircle className="spinner-icon" size={17} /> : <>Sign in <ArrowRight size={17} /></>}
            </button>
          </form>

          <p className="auth-switch">New to TaskFlow? <Link to="/register">Create an account</Link></p>
        </div>
      </section>
    </main>
  )
}
