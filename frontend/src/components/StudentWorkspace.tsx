import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Bell,
  BellRing,
  CalendarDays,
  Check,
  Clock3,
  Circle,
  ClipboardList,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import api from '../services/api'
import { apiErrorMessage } from '../services/errors'
import type { CampusEvent, EventForm, StudentTask, TaskForm, WorkspaceReminder } from '../types'

const initialTaskForm: TaskForm = { title: '', dueDate: '', priority: 'medium' }
const initialEventForm: EventForm = { title: '', description: '', location: '', startsAt: '' }

function formatDueDate(value: string) {
  if (!value) return 'No deadline'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    .format(new Date(value))
}

function formatEventDate(value: string) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
    .format(new Date(value))
}

interface StudentWorkspaceProps {
  userId: string
}

interface TasksResponse {
  tasks: StudentTask[]
}

interface EventsResponse {
  events: CampusEvent[]
}

interface TaskResponse {
  task: StudentTask
}

interface EventResponse {
  event: CampusEvent
}

export default function StudentWorkspace({ userId }: StudentWorkspaceProps) {
  const [tasks, setTasks] = useState<StudentTask[]>([])
  const [events, setEvents] = useState<CampusEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [taskError, setTaskError] = useState('')
  const [eventError, setEventError] = useState('')
  const [taskNotice, setTaskNotice] = useState('')
  const [eventNotice, setEventNotice] = useState('')
  const [taskForm, setTaskForm] = useState<TaskForm>(initialTaskForm)
  const [eventForm, setEventForm] = useState<EventForm>(initialEventForm)
  const [savingTask, setSavingTask] = useState(false)
  const [savingEvent, setSavingEvent] = useState(false)
  const [taskActionId, setTaskActionId] = useState('')
  const [eventActionId, setEventActionId] = useState('')
  const [reminders, setReminders] = useState<WorkspaceReminder[]>([])
  const [browserPermission, setBrowserPermission] = useState(
    () => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission),
  )
  const [browserAlertMessage, setBrowserAlertMessage] = useState('')
  const deliveredReminders = useRef<Set<string>>(new Set())

  useEffect(() => {
    let active = true
    async function loadWorkspace() {
      try {
        const [taskResponse, eventResponse] = await Promise.all([
          api.get<TasksResponse>('/api/tasks'),
          api.get<EventsResponse>('/api/events'),
        ])
        if (!active) return
        setTasks(taskResponse.data.tasks)
        setEvents(eventResponse.data.events)
      } catch (error) {
        if (active) setLoadError(apiErrorMessage(error, 'Could not load tasks and events. Please try again.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    loadWorkspace()
    return () => { active = false }
  }, [])

  useEffect(() => {
    function checkDeadlines() {
      const now = Date.now()
      tasks.forEach((task) => {
        if (task.completed || !task.dueDate) return
        const remaining = new Date(task.dueDate).getTime() - now
        const reminderType = remaining <= 0 ? 'due' : remaining <= 24 * 60 * 60 * 1000 ? 'day-before' : ''
        if (!reminderType) return

        const reminderId = `${task.id}:${task.dueDate}:${reminderType}`
        if (deliveredReminders.current.has(reminderId)) return
        deliveredReminders.current.add(reminderId)

        const title = reminderType === 'due' ? 'Submission deadline reached' : 'Submission due within 24 hours'
        const message = `${task.title} · ${formatDueDate(task.dueDate)}`
        setReminders((current) => [{ id: reminderId, title, message }, ...current].slice(0, 5))

        if (browserPermission === 'granted') {
          try {
            new Notification(title, { body: message })
          } catch (error) {
            console.error('Could not display a browser reminder:', error)
            setBrowserAlertMessage('Browser alert failed; in-app reminders are still active.')
          }
        }
      })
    }

    checkDeadlines()
    const timer = window.setInterval(checkDeadlines, 60_000)
    return () => window.clearInterval(timer)
  }, [tasks, browserPermission])

  async function enableBrowserNotifications() {
    setBrowserAlertMessage('')
    if (typeof Notification === 'undefined') {
      setBrowserPermission('unsupported')
      setBrowserAlertMessage('This browser does not support notifications. In-app reminders are active.')
      return
    }
    try {
      const permission = await Notification.requestPermission()
      setBrowserPermission(permission)
      setBrowserAlertMessage(
        permission === 'granted'
          ? 'Browser reminders are enabled.'
          : 'Browser notifications were not enabled. In-app reminders are still active.',
      )
    } catch (error) {
      console.error('Could not request browser notification permission:', error)
      setBrowserAlertMessage('Could not enable browser notifications. In-app reminders are still active.')
    }
  }

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTaskError('')
    setTaskNotice('')
    setSavingTask(true)
    try {
      const payload = {
        ...taskForm,
        dueDate: taskForm.dueDate ? new Date(taskForm.dueDate).toISOString() : '',
      }
      const { data } = await api.post<TaskResponse>('/api/tasks', payload)
      setTasks((current) => [...current, data.task])
      setTaskForm(initialTaskForm)
      setTaskNotice('Task added.')
    } catch (error) {
      setTaskError(apiErrorMessage(error, 'Could not add the task. Please try again.'))
    } finally {
      setSavingTask(false)
    }
  }

  async function updateTaskStatus(task: StudentTask) {
    const status = task.status === 'submitted' ? 'open' : 'submitted'
    if (status === 'submitted' && !window.confirm(`Mark "${task.title}" as submitted?`)) return
    setTaskError('')
    setTaskNotice('')
    setTaskActionId(task.id)
    try {
      const { data } = await api.patch<TaskResponse>(`/api/tasks/${task.id}`, { status })
      setTasks((current) => current.map((item) => (item.id === task.id ? data.task : item)))
      setTaskNotice(status === 'submitted' ? 'Submission recorded successfully.' : 'Submission status reset.')
      if (status === 'submitted' && browserPermission === 'granted') {
        try {
          new Notification('Submission recorded', { body: `${task.title} was marked as submitted.` })
        } catch (error) {
          console.error('Could not display the submission confirmation:', error)
          setBrowserAlertMessage('Submission saved, but its browser alert could not be displayed.')
        }
      }
    } catch (error) {
      setTaskError(apiErrorMessage(error, 'Could not update the submission status. Please try again.'))
    } finally {
      setTaskActionId('')
    }
  }

  async function removeTask(task: StudentTask) {
    setTaskError('')
    setTaskNotice('')
    setTaskActionId(task.id)
    try {
      await api.delete(`/api/tasks/${task.id}`)
      setTasks((current) => current.filter((item) => item.id !== task.id))
      setTaskNotice('Task removed.')
    } catch (error) {
      setTaskError(apiErrorMessage(error, 'Could not remove the task. Please try again.'))
    } finally {
      setTaskActionId('')
    }
  }

  async function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setEventError('')
    setEventNotice('')
    setSavingEvent(true)
    try {
      const payload = {
        ...eventForm,
        startsAt: new Date(eventForm.startsAt).toISOString(),
      }
      const { data } = await api.post<EventResponse>('/api/events', payload)
      setEvents((current) => [...current, data.event].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()))
      setEventForm(initialEventForm)
      setEventNotice('Campus event posted.')
    } catch (error) {
      setEventError(apiErrorMessage(error, 'Could not post the event. Please try again.'))
    } finally {
      setSavingEvent(false)
    }
  }

  async function removeEvent(event: CampusEvent) {
    setEventError('')
    setEventNotice('')
    setEventActionId(event.id)
    try {
      await api.delete(`/api/events/${event.id}`)
      setEvents((current) => current.filter((item) => item.id !== event.id))
      setEventNotice('Event removed.')
    } catch (error) {
      setEventError(apiErrorMessage(error, 'Could not remove the event. Please try again.'))
    } finally {
      setEventActionId('')
    }
  }

  return (
    <section className="student-workspace" aria-labelledby="student-workspace-title">
      <div className="student-workspace-intro">
        <span className="auth-kicker">STUDENT WORKSPACE</span>
        <h2 id="student-workspace-title">Tasks and campus events</h2>
        <p>Keep track of your work and share upcoming events with other students.</p>
      </div>
      {loadError && <div className="form-alert" role="alert">{loadError}</div>}
      <div className="student-workspace-grid">
        <section className="workspace-panel" aria-labelledby="task-panel-title">
          <div className="workspace-panel-heading">
            <span className="workspace-panel-icon"><ClipboardList size={19} /></span>
            <div><h3 id="task-panel-title">Task tracker</h3><p>Your personal to-do list</p></div>
          </div>
          <div className="workspace-reminder-settings">
            <p><Clock3 size={14} /> Reminders 24 hours before and at the deadline</p>
            {browserPermission === 'granted' ? (
              <span className="workspace-alert-enabled"><BellRing size={14} /> Browser alerts on</span>
            ) : browserPermission === 'denied' || browserPermission === 'unsupported' ? (
              <span className="workspace-alert-limited"><Bell size={14} /> In-app alerts on</span>
            ) : (
              <button className="workspace-alert-button" type="button" onClick={enableBrowserNotifications}>
                <Bell size={14} /> Enable browser alerts
              </button>
            )}
          </div>
          {browserAlertMessage && <p className="workspace-alert-message" role="status">{browserAlertMessage}</p>}
          <form className="workspace-form" onSubmit={createTask}>
            <label>Task title
              <input
                value={taskForm.title}
                onChange={(event) => setTaskForm((current) => ({ ...current, title: event.target.value }))}
                minLength={2}
                maxLength={100}
                placeholder="e.g. Submit project proposal"
                required
              />
            </label>
            <div className="workspace-form-row">
              <label>Due date and time
                <input
                  type="datetime-local"
                  value={taskForm.dueDate}
                  onChange={(event) => setTaskForm((current) => ({ ...current, dueDate: event.target.value }))}
                />
              </label>
              <label>Priority
                <select
                  value={taskForm.priority}
                  onChange={(event) => {
                    const priority = event.target.value
                    if (priority === 'low' || priority === 'medium' || priority === 'high') {
                      setTaskForm((current) => ({ ...current, priority }))
                    }
                  }}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
            </div>
            <button className="primary-button workspace-submit" type="submit" disabled={savingTask}>
              <Plus size={16} /> {savingTask ? 'Adding…' : 'Add task'}
            </button>
          </form>
          {taskError && <p className="workspace-error" role="alert">{taskError}</p>}
          {taskNotice && <p className="workspace-success" role="status">{taskNotice}</p>}
          {reminders.length > 0 && (
            <div className="workspace-reminders" aria-live="assertive">
              {reminders.map((reminder) => (
                <div className="workspace-reminder" key={reminder.id} role="alert">
                  <BellRing size={16} />
                  <span><strong>{reminder.title}</strong><small>{reminder.message}</small></span>
                  <button
                    className="workspace-dismiss-reminder"
                    type="button"
                    onClick={() => setReminders((current) => current.filter((item) => item.id !== reminder.id))}
                    aria-label="Dismiss reminder"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="workspace-list" aria-live="polite">
            {loading ? <p className="workspace-empty">Loading tasks…</p> : loadError ? (
              <p className="workspace-empty">Tasks are unavailable until the workspace reconnects.</p>
            ) : tasks.length === 0 ? (
              <p className="workspace-empty">No tasks yet. Add one above to get started.</p>
            ) : tasks.map((task) => (
              <article className={`workspace-item task-item${task.completed ? ' is-complete' : ''}`} key={task.id}>
                <button
                  className="workspace-icon-button task-toggle"
                  type="button"
                  onClick={() => updateTaskStatus(task)}
                  disabled={taskActionId === task.id}
                  aria-label={task.status === 'submitted' ? `Reopen ${task.title} submission` : `Mark ${task.title} as submitted`}
                  aria-pressed={task.status === 'submitted'}
                >
                  {task.completed ? <Check size={17} /> : <Circle size={17} />}
                </button>
                <div className="workspace-item-content">
                  <strong>{task.title}</strong>
                  <div className="workspace-item-meta">
                    <span><CalendarDays size={13} /> {formatDueDate(task.dueDate)}</span>
                    <span className={`priority-chip priority-${task.priority}`}>{task.priority}</span>
                    <span className={`task-status-chip ${task.status === 'submitted' ? 'submitted' : ''}`}>
                      {task.status === 'submitted' ? 'Submitted' : task.status === 'completed' ? 'Completed' : 'Open'}
                    </span>
                  </div>
                </div>
                <button
                  className="workspace-icon-button"
                  type="button"
                  onClick={() => removeTask(task)}
                  disabled={taskActionId === task.id}
                  aria-label={`Delete ${task.title}`}
                >
                  <Trash2 size={16} />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="workspace-panel" aria-labelledby="events-panel-title">
          <div className="workspace-panel-heading">
            <span className="workspace-panel-icon events"><CalendarDays size={19} /></span>
            <div><h3 id="events-panel-title">Campus events</h3><p>Discover and post upcoming events</p></div>
          </div>
          <form className="workspace-form" onSubmit={createEvent}>
            <label>Event title
              <input
                value={eventForm.title}
                onChange={(event) => setEventForm((current) => ({ ...current, title: event.target.value }))}
                minLength={2}
                maxLength={100}
                placeholder="e.g. Design club meetup"
                required
              />
            </label>
            <div className="workspace-form-row">
              <label>Date and time
                <input
                  type="datetime-local"
                  value={eventForm.startsAt}
                  onChange={(event) => setEventForm((current) => ({ ...current, startsAt: event.target.value }))}
                  required
                />
              </label>
              <label>Location
                <input
                  value={eventForm.location}
                  onChange={(event) => setEventForm((current) => ({ ...current, location: event.target.value }))}
                  maxLength={120}
                  placeholder="Optional"
                />
              </label>
            </div>
            <label>Description
              <textarea
                value={eventForm.description}
                onChange={(event) => setEventForm((current) => ({ ...current, description: event.target.value }))}
                maxLength={500}
                rows={3}
                placeholder="A few details for other students (optional)"
              />
            </label>
            <button className="primary-button workspace-submit" type="submit" disabled={savingEvent}>
              <Plus size={16} /> {savingEvent ? 'Posting…' : 'Post event'}
            </button>
          </form>
          {eventError && <p className="workspace-error" role="alert">{eventError}</p>}
          {eventNotice && <p className="workspace-success" role="status">{eventNotice}</p>}
          <div className="workspace-list" aria-live="polite">
            {loading ? <p className="workspace-empty">Loading events…</p> : loadError ? (
              <p className="workspace-empty">Events are unavailable until the workspace reconnects.</p>
            ) : events.length === 0 ? (
              <p className="workspace-empty">No upcoming events yet. Be the first to post one.</p>
            ) : events.map((event) => (
              <article className="workspace-item event-item" key={event.id}>
                <div className="workspace-item-content">
                  <strong>{event.title}</strong>
                  <div className="workspace-item-meta">
                    <span><CalendarDays size={13} /> {formatEventDate(event.startsAt)}</span>
                    {event.location && <span><MapPin size={13} /> {event.location}</span>}
                  </div>
                  {event.description && <p>{event.description}</p>}
                  <small>Posted by {event.organizerName}</small>
                </div>
                {event.createdBy === userId && (
                  <button
                    className="workspace-icon-button"
                    type="button"
                    onClick={() => removeEvent(event)}
                    disabled={eventActionId === event.id}
                    aria-label={`Delete ${event.title}`}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </section>
  )
}
