import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Check, LogOut, Save } from 'lucide-react'
import BrandMark from '../components/BrandMark'
import useAuth from '../context/useAuth'
import api from '../services/api'
import { apiErrorMessage } from '../services/errors'
import type { AccentColor, AuthResponse } from '../types'

const profileFields = [
  ['university', 'University', 'Your university'],
  ['major', 'Major or program', 'e.g. Computer Science'],
  ['semester', 'Semester', 'e.g. Semester 4'],
] as const

const avatarPresets: [string, string, string][] = [
  ['student-01', 'Student Portrait', 'png'],
  ['student-02', 'Campus Portrait', 'png'],
  ['student-03', 'Side Profile', 'png'],
  ['student-04', 'Campus Student', 'png'],
]

interface StudentAvatarProps {
  preset?: string
  size?: number
}

interface ProfileForm {
  name: string
  university: string
  major: string
  semester: string
  bio: string
  avatarPreset: string
  coverImageUrl: string
  dashboardTitle: string
  accentColor: AccentColor
  showUpcomingTasks: boolean
  showCampusEvents: boolean
}

function StudentAvatar({ preset = 'student-01', size = 68 }: StudentAvatarProps) {
  const [id, label, extension] = avatarPresets.find(([value]) => value === preset) || avatarPresets[0]
  return (
    <img className="avatar-art" width={size} height={size} src={`/avatars/${id}.${extension}`} alt={`${label} avatar`} />
  )
}

export default function StudentProfile() {
  const { user, setUser, clearServiceError } = useAuth()
  const [form, setForm] = useState<ProfileForm>({
    name: user?.name || '',
    university: user?.university || '',
    major: user?.major || '',
    semester: user?.semester || '',
    bio: user?.bio || '',
    avatarPreset: avatarPresets.some(([id]) => id === user?.avatarPreset) ? user?.avatarPreset || '' : avatarPresets[0][0],
    coverImageUrl: user?.coverImageUrl || '',
    dashboardTitle: user?.dashboardTitle || 'My Student Dashboard',
    accentColor: user?.accentColor || 'violet',
    showUpcomingTasks: user?.showUpcomingTasks !== false,
    showCampusEvents: user?.showCampusEvents !== false,
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const navigate = useNavigate()

  if (!user) return null

  function updateField(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = event.target
    const fieldValue = event.target instanceof HTMLInputElement && event.target.type === 'checkbox'
      ? event.target.checked
      : value
    setForm((current) => ({ ...current, [name]: fieldValue }))
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setError('')
    setSaving(true)
    try {
      const { data } = await api.patch<AuthResponse>('/api/auth/profile', form)
      setUser(data.user)
      setMessage('Profile saved successfully.')
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not save your profile. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  async function logout() {
    setSigningOut(true)
    try {
      await api.post('/api/auth/logout')
      setUser(null)
      clearServiceError()
      navigate('/', { replace: true })
    } catch (requestError) {
      setError(apiErrorMessage(requestError, 'Could not sign out. Please try again.'))
      setSigningOut(false)
    }
  }

  return (
    <main className="profile-page">
      <header className="profile-topbar">
        <Link className="brand" to="/"><BrandMark /><span className="brand-wordmark">Campus<span>Sphere</span></span></Link>
        <button className="secondary-button logout-button" onClick={logout} disabled={signingOut}>
          <LogOut size={16} /> {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </header>
      <section className="profile-layout">
        <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to home</Link>
        <div className="profile-heading">
          <div className="profile-avatar"><StudentAvatar preset={form.avatarPreset} size={56} /></div>
          <div><span className="auth-kicker">STUDENT PROFILE</span><h1>Your profile</h1><p>Keep your campus identity up to date.</p></div>
        </div>
        <form className="profile-form" onSubmit={saveProfile}>
          {error && <div className="form-alert" role="alert">{error}</div>}
          {message && <div className="form-success" role="status">{message}</div>}
          <div className={`dashboard-preview accent-${form.accentColor}`}>
            {form.coverImageUrl && <img className="dashboard-cover" src={form.coverImageUrl} alt="" />}
            <div className="dashboard-preview-overlay">
              <div className="dashboard-preview-avatar"><StudentAvatar preset={form.avatarPreset} size={48} /></div>
              <div>
                <small>Dashboard preview</small>
                <strong>{form.dashboardTitle || 'My Student Dashboard'}</strong>
                <span>{form.name || 'Student'} · {form.major || 'Your program'}</span>
              </div>
            </div>
            <div className="dashboard-widget-row">
              {form.showUpcomingTasks && <div><span>Upcoming tasks</span></div>}
              {form.showCampusEvents && <div><span>Campus events</span></div>}
              {!form.showUpcomingTasks && !form.showCampusEvents && <div><span>Custom space</span></div>}
            </div>
          </div>
          <div className="profile-section-heading">
            <span>Personal details</span>
            <small>Update the information shown on your dashboard</small>
          </div>
          <div className="profile-fields">
            <label className="full-field">Full name<input name="name" value={form.name} onChange={updateField} required minLength={2} maxLength={80} /></label>
            <label className="full-field">Email address<input value={user.email} disabled readOnly /></label>
            {profileFields.map(([name, label, placeholder]) => (
              <label key={name}>{label}<input name={name} value={form[name]} onChange={updateField} maxLength={name === 'semester' ? 40 : 120} placeholder={placeholder} /></label>
            ))}
            <label className="full-field">About you<textarea name="bio" value={form.bio} onChange={updateField} maxLength={500} rows={4} placeholder="A short introduction…" /></label>
          </div>
          <div className="profile-section-heading">
            <span>Dashboard customization</span>
            <small>Choose the title, style and widgets you want</small>
          </div>
          <div className="profile-fields">
            <fieldset className="full-field avatar-options">
              <legend>Choose a student avatar</legend>
              {avatarPresets.map(([value, label]) => (
                <label key={value} className={form.avatarPreset === value ? 'selected' : ''}>
                  <input type="radio" name="avatarPreset" value={value} checked={form.avatarPreset === value} onChange={updateField} />
                  <span className="avatar-choice-portrait">
                    <span className="avatar-choice-image">
                      <StudentAvatar preset={value} size={132} />
                    </span>
                    {form.avatarPreset === value && <span className="avatar-choice-check"><Check size={19} strokeWidth={2.5} /></span>}
                  </span>
                  <span>{label}</span>
                </label>
              ))}
            </fieldset>
            <label className="full-field">Dashboard title<input name="dashboardTitle" value={form.dashboardTitle} onChange={updateField} required minLength={2} maxLength={80} /></label>
            <label className="full-field">Cover image URL<input name="coverImageUrl" type="url" value={form.coverImageUrl} onChange={updateField} maxLength={2048} placeholder="https://…" /></label>
            <fieldset className="full-field accent-options">
              <legend>Accent color</legend>
              {[
                ['violet', 'Violet'],
                ['blue', 'Blue'],
                ['cyan', 'Cyan'],
                ['emerald', 'Emerald'],
              ].map(([value, label]) => (
                <label key={value}>
                  <input type="radio" name="accentColor" value={value} checked={form.accentColor === value} onChange={updateField} />
                  <span className={`accent-swatch ${value}`} />{label}
                </label>
              ))}
            </fieldset>
            <div className="dashboard-toggles">
              <label><input type="checkbox" name="showUpcomingTasks" checked={form.showUpcomingTasks} onChange={updateField} /><span><b>Upcoming tasks</b><small>Show a task summary widget</small></span></label>
              <label><input type="checkbox" name="showCampusEvents" checked={form.showCampusEvents} onChange={updateField} /><span><b>Campus events</b><small>Show an events summary widget</small></span></label>
            </div>
          </div>
          <button className="primary-button" type="submit" disabled={saving}><Save size={17} /> {saving ? 'Saving…' : 'Save profile'}</button>
        </form>
        <p className="profile-role">Account type: <strong>{user.role}</strong></p>
      </section>
    </main>
  )
}
