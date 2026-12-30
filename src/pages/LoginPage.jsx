// ---------------------------------------------------------------------------
// LoginPage: the Login and Create Account screens (this was the admin "Team Login" page;
// everyone uses it now, admins included). Same look: the MM logo above a red-strip box.
//   /login           - Login (mode="login")
//   /create-account  - Create Account (mode="create")
//
// Pages that send people here pass where they came from as `state.from` (like
// <Link to="/login" state={{ from: '/admin' }}>). Once logged in, they go back there, or to
// their Profile if there's nowhere to go back to.
// ---------------------------------------------------------------------------

import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useData } from '../context/DataContext'
import { isValidEmail, passwordProblems } from '../utils/auth'
import { showToast } from '../utils/toast'
import MMLogo from '../components/MMLogo'

function LoginPage({ mode }) {
  const { user, authChecking } = useData()
  const location = useLocation()
  const from = location.state?.from ?? '/profile'
  // Settings > Account > "Log in to a different account" opens this page while logged in. The
  // current account stays logged in until a new email and password work (Supabase then swaps
  // the login over); a wrong password changes nothing.
  const switching = Boolean(location.state?.switchAccount) && mode !== 'create'

  if (authChecking) {
    return <div className="page"><p className="empty-note">Loading…</p></div>
  }
  // Already logged in (or just did): go on to where they were headed.
  if (user && !switching) return <Navigate to={from} replace />

  return (
    <div className="page login-page">
      <div className="mm-logo login-page__logo" aria-hidden="true"><MMLogo /></div>
      {/* `key` gives each mode a fresh, empty form. */}
      {mode === 'create' ? <CreateForm key="create" from={from} />
        : <LoginForm key="login" from={from} switchingFrom={switching ? user?.email : null} />}
    </div>
  )
}

// ---------- Login ----------
// `switchingFrom`: the email currently logged in, when logging in to a different account.
function LoginForm({ from, switchingFrom = null }) {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // What went wrong: null, 'invalid' (no such account / wrong password), or a message to show.
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setBusy(true)
    setError(null)
    const { error: loginError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    // On success the login is noticed and LoginPage moves on. When switching accounts, the
    // page doesn't move on by itself (someone was already logged in), so go there now.
    if (!loginError) {
      showToast(switchingFrom ? `Logged in as ${email.trim()}` : 'Logged in', 'success')
      if (switchingFrom) navigate(from, { replace: true })
    }
    else if (loginError.code === 'invalid_credentials' || /invalid login credentials/i.test(loginError.message)) {
      // Supabase gives this same answer for an unknown email and a wrong password.
      setError('invalid')
    } else {
      setError(loginError.message)
    }
  }

  return (
    <form className="panel panel--outline panel--red login-page__box" onSubmit={handleSubmit} noValidate>
      <h2 className="panel__title">{switchingFrom ? 'Log in to a different account' : 'Login'}</h2>
      {switchingFrom && (
        <p className="login-page__note">
          You’re logged in as <strong>{switchingFrom}</strong>. Logging in here switches to the other account.
        </p>
      )}
      <label className="field">
        <span className="field__label">Email</span>
        <input type="email" autoComplete="email" placeholder="Enter email..." value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className="field">
        <span className="field__label">Password</span>
        <input type="password" autoComplete="current-password" placeholder="Enter password..." value={password}
          onChange={(e) => setPassword(e.target.value)} />
      </label>
      {error && (
        <p className="login-page__error" role="alert">
          {error === 'invalid' ? (
            <>Invalid credentials, create an account <Link to="/create-account" state={{ from }}>here</Link></>
          ) : error}
        </p>
      )}
      <button type="submit" className="button button--primary login-page__submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
      <div className="login-page__divider" role="separator" />
      <Link to="/create-account" state={{ from }} className="button button--light login-page__submit">
        New here? Create an account
      </Link>
    </form>
  )
}

// ---------- Create Account ----------
function CreateForm({ from }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // What's wrong, shown after pressing Create account: { email, password: [rules broken], other }.
  const [errors, setErrors] = useState({})
  // Shown when the account is made but must be confirmed by email first.
  const [confirmSent, setConfirmSent] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = {}
    if (!isValidEmail(email)) found.email = 'Enter a valid email, like name@example.com.'
    const problems = passwordProblems(password)
    if (problems.length > 0) found.password = problems
    setErrors(found)
    if (found.email || found.password) return

    setBusy(true)
    const { data, error } = await supabase.auth.signUp({ email: email.trim(), password })
    setBusy(false)
    // An email that's already registered: Supabase either says so, or (when email confirmation
    // is on) quietly returns a user with no identities.
    const taken = error?.code === 'user_already_exists' || /already registered/i.test(error?.message ?? '')
      || (!error && data.user?.identities?.length === 0)
    if (taken) setErrors({ other: 'taken' })
    else if (error) setErrors({ other: error.message })
    // Logged straight in: LoginPage notices and moves on.
    else if (data.session) showToast('Account created. Welcome to Madison Music!', 'success')
    // Email confirmation is switched on in Supabase, so there's no login until it's confirmed.
    else setConfirmSent(true)
  }

  if (confirmSent) {
    return (
      <div className="panel panel--outline panel--red login-page__box">
        <h2 className="panel__title">Create Account</h2>
        <p role="status">Account created! Check your email to confirm it, then log in.</p>
        <Link to="/login" state={{ from }} className="button button--primary login-page__submit">Go to login</Link>
      </div>
    )
  }

  return (
    <form className="panel panel--outline panel--red login-page__box" onSubmit={handleSubmit} noValidate>
      <h2 className="panel__title">Create Account</h2>
      <div className="field">
        <label className="field__label" htmlFor="create-email">Email</label>
        <input id="create-email" type="email" autoComplete="email" placeholder="Enter email..." value={email}
          aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'create-email-error' : undefined}
          onChange={(e) => setEmail(e.target.value)} />
        {errors.email && <p id="create-email-error" className="login-page__error" role="alert">{errors.email}</p>}
      </div>
      <div className="field">
        <label className="field__label" htmlFor="create-password">Password</label>
        <input id="create-password" type="password" autoComplete="new-password" placeholder="Enter password..." value={password}
          aria-describedby="create-password-hint" aria-invalid={Boolean(errors.password)}
          onChange={(e) => setPassword(e.target.value)} />
        <p id="create-password-hint" className="login-page__hint">
          At least 7 characters, with an uppercase letter, a lowercase letter, a number and a symbol.
        </p>
        {errors.password && (
          <div className="login-page__error" role="alert">
            Password must:
            <ul className="login-page__problems">
              {errors.password.map((p) => <li key={p}>{p}</li>)}
            </ul>
          </div>
        )}
      </div>
      {errors.other && (
        <p className="login-page__error" role="alert">
          {errors.other === 'taken' ? (
            <>An account with this email already exists. <Link to="/login" state={{ from }}>Log in instead</Link></>
          ) : errors.other}
        </p>
      )}
      <button type="submit" className="button button--primary login-page__submit" disabled={busy}>
        {busy ? 'Creating account…' : 'Create account'}
      </button>
      <p className="login-page__switch">
        Already have an account? <Link to="/login" state={{ from }}>Log in</Link>
      </p>
    </form>
  )
}

export default LoginPage
