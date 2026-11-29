import { lazy, Suspense, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Link, Route, Routes } from 'react-router-dom'
import {
  ArrowRight,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  MapPin,
  Menu,
  Moon,
  Sun,
  UserRound,
  X,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import AuthPage from './pages/AuthPage'
import StudentProfile from './pages/StudentProfile'
import StudentWorkspacePage from './pages/StudentWorkspacePage'
import ProtectedRoute from './components/ProtectedRoute'
import BrandMark from './components/BrandMark'
import useAuth from './context/useAuth'
import './App.css'

const CampusScene = lazy(() => import('./three/CampusScene'))

type Theme = 'dark' | 'light'

const features: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ClipboardList,
    title: 'Task tracking',
    text: 'Organize assignments with priorities, deadlines and submission status.',
  },
  {
    icon: Bell,
    title: 'Deadline reminders',
    text: 'Get reminders 24 hours before a deadline and again when it is due.',
  },
  {
    icon: CalendarDays,
    title: 'Campus events',
    text: 'Browse upcoming events or post activities for other students.',
  },
  {
    icon: UserRound,
    title: 'Student profile',
    text: 'Personalize your profile, dashboard title, accent color and widgets.',
  },
]

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.25 },
  transition: { duration: 0.65, ease: 'easeOut' as const },
}

interface NavbarProps {
  theme: Theme
  toggleTheme: () => void
}

function Navbar({ theme, toggleTheme }: NavbarProps) {
  const [open, setOpen] = useState(false)
  const { user } = useAuth()

  const links: [string, string][] = [
    ['Platform', '#platform'],
    ['Features', '#features'],
    ['How it works', '#how-it-works'],
  ]

  return (
    <header className="nav-wrap">
      <nav className="navbar" aria-label="Primary navigation">
        <a className="brand" href="#" aria-label="CampusSphere home">
          <BrandMark />
          <span className="brand-wordmark">Campus<span>Sphere</span></span>
        </a>

        <div className="nav-links">
          {links.map(([label, href]) => (
            <a key={label} href={href}>{label}</a>
          ))}
        </div>

        <div className="nav-actions">
          <button className="icon-button" onClick={toggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user
            ? <Link className="text-button" to="/profile">My profile</Link>
            : <Link className="text-button nav-login" to="/login">Log in</Link>}
          {user
            ? <Link className="primary-button small" to="/workspace">Open workspace <ArrowRight size={16} /></Link>
            : <Link className="primary-button small" to="/register">Sign up <ArrowRight size={16} /></Link>}
          <button className="menu-button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      {open && (
        <motion.div className="mobile-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          {links.map(([label, href]) => (
            <a key={label} href={href} onClick={() => setOpen(false)}>{label}</a>
          ))}
          {user && <Link className="mobile-login" to="/workspace" onClick={() => setOpen(false)}>Student workspace</Link>}
          {!user && <Link className="mobile-login" to="/login" onClick={() => setOpen(false)}>Log in</Link>}
          <Link className="mobile-signup" to={user ? '/profile' : '/register'} onClick={() => setOpen(false)}>
            {user ? 'My profile' : 'Sign up'}
          </Link>
        </motion.div>
      )}
    </header>
  )
}

function Hero() {
  const { user } = useAuth()

  return (
    <section className="hero-section">
      <div className="hero-grid" />
      <div className="hero-glow glow-one" />
      <div className="hero-glow glow-two" />
      <div className="hero-content">
        <motion.div className="hero-copy" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.75 }}>
          <div className="eyebrow"><span className="pulse-dot" /> Built for modern campus life</div>
          <h1>Your campus.<br /><span>Your connected world.</span></h1>
          <p className="hero-lead">Plan assignments, track submission deadlines and keep up with campus events in one focused student workspace.</p>
          <div className="hero-actions">
            <Link className="primary-button" to={user ? '/workspace' : '/register'}>{user ? 'Open your workspace' : 'Start your journey'} <ArrowRight size={18} /></Link>
            <a className="secondary-button" href="#platform">Explore platform</a>
          </div>
          <div className="student-proof">
            <div className="avatar-stack" aria-hidden="true">
              <span>AK</span><span>RM</span><span>JS</span><span>+</span>
            </div>
            <div><strong>Built for student life</strong><small>Tasks, deadlines and campus events.</small></div>
          </div>
        </motion.div>

        <motion.div className="hero-visual" initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1, delay: 0.15 }}>
          <Suspense fallback={<div className="scene-fallback"><span /></div>}>
            <CampusScene />
          </Suspense>
          <motion.div className="floating-card card-top" animate={{ y: [0, -8, 0] }} transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}>
            <span className="card-icon violet"><Bell size={17} /></span>
            <div><small>Task preview</small><strong>Example assignment</strong></div>
            <span className="card-time">Due soon</span>
          </motion.div>
          <motion.div className="floating-card card-bottom" animate={{ y: [0, 8, 0] }} transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}>
            <span className="card-icon cyan"><CalendarDays size={17} /></span>
            <div><small>Event preview</small><strong>Design club meetup</strong></div>
            <span className="card-time">Tomorrow</span>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

function Platform() {
  return (
    <section className="section platform-section" id="platform">
      <motion.div {...fadeUp} className="section-heading centered">
        <span className="section-kicker">THE CONNECTED CAMPUS</span>
        <h2>Everything you need to move forward</h2>
        <p>CampusSphere brings personal task deadlines, submission tracking and campus event posts into one student workspace.</p>
      </motion.div>
      <div className="feature-grid" id="features">
        {features.map((feature, index) => {
          const Icon = feature.icon
          return (
            <motion.article key={feature.title} className="feature-card" {...fadeUp} transition={{ duration: 0.55, delay: index * 0.08 }}>
              <div className="feature-icon"><Icon size={22} /></div>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
              <a href="#get-started" aria-label={`Learn about ${feature.title}`}><ChevronRight size={18} /></a>
            </motion.article>
          )
        })}
      </div>
    </section>
  )
}

function HowItWorks() {
  const steps: [string, string, string][] = [
    ['01', 'Build your profile', 'Add your course, semester and interests.'],
    ['02', 'Organize your work', 'Turn deadlines and priorities into clear action.'],
    ['03', 'Keep up with campus', 'See upcoming event posts or share details with other students.'],
  ]
  return (
    <section className="section process-section" id="how-it-works">
      <motion.div {...fadeUp} className="section-heading">
        <span className="section-kicker">HOW IT WORKS</span>
        <h2>A smarter rhythm for campus life</h2>
      </motion.div>
      <div className="process-grid">
        {steps.map(([number, title, text]) => (
          <motion.article key={number} className="process-card" {...fadeUp}>
            <span className="step-number">{number}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

function Showcase() {
  return (
    <section className="section showcase-section">
      <motion.div {...fadeUp} className="showcase-panel">
        <div className="showcase-copy">
          <span className="section-kicker">TASKS + CAMPUS EVENTS</span>
          <h2>Keep deadlines and events in view</h2>
          <p>Add tasks with due dates and priorities, record submissions, and share upcoming campus events with other students.</p>
          <div className="showcase-list">
            <span><CheckCircle2 size={17} /> Task deadlines and submission status</span>
            <span><CheckCircle2 size={17} /> In-app and optional browser reminders</span>
            <span><CheckCircle2 size={17} /> Campus events with organizer details</span>
          </div>
        </div>
        <div className="workspace-preview" aria-label="Student workspace preview">
          <div className="workspace-preview-header">
            <div className="workspace-preview-heading">
              <span className="workspace-preview-brand"><ClipboardList size={18} /></span>
              <div><strong>Student workspace</strong><small>Tasks and campus events</small></div>
            </div>
            <span className="workspace-preview-badge">Example</span>
          </div>
          <div className="workspace-preview-label">UPCOMING TASK</div>
          <div className="workspace-preview-item">
            <span className="workspace-preview-item-icon blue"><Clock3 size={16} /></span>
            <div><strong>Data Structures assignment</strong><small>Due tomorrow · High priority</small></div>
          </div>
          <div className="workspace-preview-label">CAMPUS EVENT</div>
          <div className="workspace-preview-item">
            <span className="workspace-preview-item-icon violet"><MapPin size={16} /></span>
            <div><strong>Design club meetup</strong><small>Tomorrow · Student center</small></div>
          </div>
          <div className="workspace-preview-footer">
            <span>Stay on top of your week</span>
            <Link to="/workspace" aria-label="Open student workspace"><ArrowRight size={16} /></Link>
          </div>
        </div>
      </motion.div>
    </section>
  )
}

function Stats() {
  const stats: [string, string, string][] = [
    ['Tasks', 'organized', 'Priorities, deadlines and submissions'],
    ['24-hour', 'reminders', 'Before tasks are due'],
    ['Campus', 'events', 'Post and browse upcoming activities'],
  ]
  return (
    <section className="section stats-section">
      <div className="stats-grid">
        {stats.map(([value, label, text]) => (
          <motion.div key={label} className="stat" {...fadeUp}>
            <strong>{value}</strong><span>{label}</span><small>{text}</small>
          </motion.div>
        ))}
      </div>
    </section>
  )
}

function Footer() {
  return (
    <>
      <section className="cta-section" id="get-started">
        <motion.div {...fadeUp} className="cta-card">
          <div className="cta-orbit" />
          <Zap size={24} />
          <h2>Make campus feel connected</h2>
          <p>Keep personal task deadlines and campus events together in one focused student workspace.</p>
          <Link className="primary-button" to="/register">Create your account <ArrowRight size={18} /></Link>
        </motion.div>
      </section>
      <footer>
        <div className="footer-main">
          <a className="brand" href="#"><BrandMark /><span className="brand-wordmark">Campus<span>Sphere</span></span></a>
          <p>Your Campus. Your Connected World.</p>
          <div className="footer-links"><a href="#platform">Platform</a><a href="#features">Features</a><a href="#how-it-works">How it works</a></div>
        </div>
        <div className="footer-bottom"><span>© 2026 CampusSphere</span><span>Built for student success</span></div>
      </footer>
    </>
  )
}

function LandingPage() {
  const [theme, setTheme] = useState<Theme>(() => localStorage.getItem('campussphere-theme') === 'light' ? 'light' : 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('campussphere-theme', theme)
  }, [theme])

  return (
    <div className="app-shell">
      <Navbar theme={theme} toggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')} />
      <main>
        <Hero />
        <Platform />
        <HowItWorks />
        <Showcase />
        <Stats />
        <Footer />
      </main>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route
        path="/profile"
        element={(
          <ProtectedRoute>
            <StudentProfile />
          </ProtectedRoute>
        )}
      />
      <Route
        path="/workspace"
        element={(
          <ProtectedRoute>
            <StudentWorkspacePage />
          </ProtectedRoute>
        )}
      />
      <Route path="*" element={<LandingPage />} />
    </Routes>
  )
}
