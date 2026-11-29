import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Sparkles, Users } from 'lucide-react'
import BrandMark from '../components/BrandMark'
import useAuth from '../context/useAuth'
import api from '../services/api'
import { apiErrorMessage } from '../services/errors'
import type { AuthResponse } from '../types'

interface AuthPageProps {
  mode: 'login' | 'register'
}

export default function AuthPage({ mode }: AuthPageProps) {
  const isRegister = mode === 'register'
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { user, setUser, serviceError, clearServiceError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  if (user) return <Navigate to="/workspace" replace />

  function updateField(event: ChangeEvent<HTMLInputElement>) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login'
      const { data } = await api.post<AuthResponse>(endpoint, form)
      setUser(data.user)
      clearServiceError()
      const destination = typeof location.state === 'object'
        && location.state !== null
        && 'from' in location.state
        && typeof location.state.from === 'string'
        ? location.state.from
        : '/workspace'
      navigate(destination, { replace: true })
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not connect to the server. Please try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-glow" />
      <header className="auth-topbar">
        <Link className="brand" to="/"><BrandMark /><span className="brand-wordmark">Campus<span>Sphere</span></span></Link>
        <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to home</Link>
      </header>
      <div className="auth-layout">
        <aside className="auth-showcase">
          <span className="auth-showcase-kicker"><span /> {isRegister ? 'Campus life, connected' : 'Welcome back to your circle'}</span>
          <h2>{isRegister ? <>Make room for <span>what’s next.</span></> : <>Pick up right where <span>you left off.</span></>}</h2>
          <p>{isRegister
            ? 'Bring your coursework, study circles and campus opportunities into one focused space.'
            : 'Your coursework, study circles and campus updates are ready when you are.'}</p>
          <ul className="auth-highlights">
            <li><span className="auth-highlight-icon"><Check size={17} /></span><span>Stay on top of assignments</span></li>
            <li><span className="auth-highlight-icon"><Users size={17} /></span><span>Find your study circle</span></li>
            <li><span className="auth-highlight-icon"><Sparkles size={17} /></span><span>Discover what’s happening on campus</span></li>
          </ul>
        </aside>
        <section className="auth-card">
          <span className="auth-kicker">{isRegister ? 'YOUR CAMPUS STARTS HERE' : 'WELCOME BACK'}</span>
          <h1>{isRegister ? 'Create your account' : 'Sign in to CampusSphere'}</h1>
          <p className="auth-intro">{isRegister ? 'Set up your student account and bring your campus life together.' : 'Pick up right where your campus community is.'}</p>
          {(error || serviceError) && <div className="form-alert" role="alert">{error || serviceError}</div>}
          <form onSubmit={submit}>
            {isRegister && (
              <label>
                Full name
                <input name="name" autoComplete="name" value={form.name} onChange={updateField} required minLength={2} maxLength={80} placeholder="Your name" />
              </label>
            )}
            <label>
              Email address
              <input name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required maxLength={254} placeholder="you@university.edu" />
            </label>
            <label>
              Password
              <input name="password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={updateField} required minLength={isRegister ? 8 : 1} maxLength={72} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} />
            </label>
            <button className="primary-button auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} />
            </button>
          </form>
          <p className="auth-switch">
            {isRegister ? 'Already have an account?' : 'New to CampusSphere?'}{' '}
            <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link>
          </p>
        </section>
      </div>
      <p className="auth-footnote">Your Campus. Your Connected World.</p>
    </main>
  )
}
