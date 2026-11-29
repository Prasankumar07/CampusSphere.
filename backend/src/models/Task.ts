import mongoose, { type Types } from 'mongoose'

export type TaskPriority = 'low' | 'medium' | 'high'
export type TaskRecordStatus = 'open' | 'submitted'

export interface TaskRecord {
  student: Types.ObjectId
  title: string
  dueDate: Date | null
  priority: TaskPriority
  completed: boolean
  status: TaskRecordStatus
  submittedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

const taskSchema = new mongoose.Schema<TaskRecord>({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  dueDate: { type: Date, default: null },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  completed: { type: Boolean, default: false },
  status: { type: String, enum: ['open', 'submitted'], default: 'open' },
  submittedAt: { type: Date, default: null },
}, { timestamps: true })

taskSchema.index({ student: 1, completed: 1, dueDate: 1 })

const Task = mongoose.model<TaskRecord>('Task', taskSchema)
export default Task
