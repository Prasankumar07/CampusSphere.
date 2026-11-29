export type UserRole = 'student' | 'admin'
export type AccentColor = 'violet' | 'blue' | 'cyan' | 'emerald'
export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskStatus = 'open' | 'submitted' | 'completed'

export interface UserProfile {
  id: string
  name: string
  email: string
  role: UserRole
  university: string
  major: string
  semester: string
  bio: string
  avatarUrl: string
  avatarPreset: string
  coverImageUrl: string
  dashboardTitle: string
  accentColor: AccentColor
  showUpcomingTasks: boolean
  showCampusEvents: boolean
  createdAt: string
}

export interface AuthResponse {
  success: boolean
  user: UserProfile
}

export interface ApiErrorResponse {
  success?: boolean
  message?: string
}

export interface StudentTask {
  id: string
  title: string
  dueDate: string
  priority: TaskPriority
  completed: boolean
  status: TaskStatus
  submittedAt: string | null
  createdAt: string
}

export interface CampusEvent {
  id: string
  title: string
  description: string
  location: string
  startsAt: string
  createdBy: string
  organizerName: string
}

export interface TaskForm {
  title: string
  dueDate: string
  priority: TaskPriority
}

export interface EventForm {
  title: string
  description: string
  location: string
  startsAt: string
}

export interface WorkspaceReminder {
  id: string
  title: string
  message: string
}
