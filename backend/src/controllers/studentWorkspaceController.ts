import mongoose from 'mongoose'
import type { NextFunction, Request, Response } from 'express'
import CampusEvent from '../models/CampusEvent.js'
import type { CampusEventRecord } from '../models/CampusEvent.js'
import Task from '../models/Task.js'
import type { TaskPriority, TaskRecord } from '../models/Task.js'
import type { UserDocument } from '../models/User.js'

const isoDateTimePattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/

function isTaskPriority(value: unknown): value is TaskPriority {
  return value === 'low' || value === 'medium' || value === 'high'
}

interface TaskWithId extends TaskRecord {
  _id: mongoose.Types.ObjectId
}

interface PopulatedCreator {
  _id: mongoose.Types.ObjectId
  name: string
}

type EventWithCreator = Omit<CampusEventRecord, 'createdBy'> & {
  _id: mongoose.Types.ObjectId
  createdBy: mongoose.Types.ObjectId | PopulatedCreator
}

type ParsedDueDate = { valid: true; date: Date | null } | { valid: false }

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function authenticatedUser(request: Request, response: Response): UserDocument | null {
  if (!request.user) {
    response.status(401).json({ success: false, message: 'Authentication required' })
    return null
  }
  return request.user
}

function serializeTask(task: TaskWithId) {
  const submitted = task.status === 'submitted' || Boolean(task.submittedAt)
  const completed = submitted || Boolean(task.completed)
  return {
    id: task._id.toString(),
    title: task.title,
    dueDate: task.dueDate ? task.dueDate.toISOString() : '',
    priority: task.priority,
    completed,
    status: submitted ? 'submitted' : completed ? 'completed' : 'open',
    submittedAt: task.submittedAt || null,
    createdAt: task.createdAt,
  }
}

function serializeEvent(event: EventWithCreator) {
  const creator = event.createdBy
  const populatedCreator = !(creator instanceof mongoose.Types.ObjectId)
  return {
    id: event._id.toString(),
    title: event.title,
    description: event.description,
    location: event.location,
    startsAt: event.startsAt,
    createdBy: populatedCreator ? creator._id.toString() : creator.toString(),
    organizerName: populatedCreator ? creator.name : 'Student',
  }
}

function parseDueDate(value: unknown): ParsedDueDate {
  if (value === '' || value === null || value === undefined) return { valid: true, date: null }
  if (typeof value !== 'string') return { valid: false }
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const date = new Date(`${value}T00:00:00.000Z`)
    return date.toISOString().slice(0, 10) === value ? { valid: true, date } : { valid: false }
  }
  if (!isoDateTimePattern.test(value)) return { valid: false }
  const date = new Date(value)
  return Number.isNaN(date.getTime()) || date.toISOString() !== value
    ? { valid: false }
    : { valid: true, date }
}

function parseEventDate(value: unknown): Date | null {
  if (typeof value !== 'string' || !isoDateTimePattern.test(value)) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) || date.toISOString() !== value ? null : date
}

export async function listTasks(request: Request, response: Response, next: NextFunction) {
  try {
    const user = authenticatedUser(request, response)
    if (!user) return
    const tasks = await Task.find({ student: user._id })
      .sort({ completed: 1, dueDate: 1, createdAt: -1 })
      .lean()
    return response.json({ success: true, tasks: tasks.map(serializeTask) })
  } catch (error) {
    return next(error)
  }
}

export async function createTask(request: Request, response: Response, next: NextFunction) {
  try {
    const user = authenticatedUser(request, response)
    if (!user) return
    if (!isRecord(request.body)) {
      return response.status(400).json({ success: false, message: 'A JSON object is required' })
    }

    const { title, dueDate = '', priority = 'medium' } = request.body
    const parsedDueDate = parseDueDate(dueDate)
    if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 100) {
      return response.status(400).json({ success: false, message: 'Task title must be between 2 and 100 characters' })
    }
    if (!parsedDueDate.valid) {
      return response.status(400).json({ success: false, message: 'Choose a valid task due date' })
    }
    if (!isTaskPriority(priority)) {
      return response.status(400).json({ success: false, message: 'Choose a valid task priority' })
    }

    const task = await Task.create({
      student: user._id,
      title: title.trim(),
      dueDate: parsedDueDate.date,
      priority,
    })
    return response.status(201).json({ success: true, task: serializeTask(task) })
  } catch (error) {
    return next(error)
  }
}

export async function updateTask(request: Request, response: Response, next: NextFunction) {
  try {
    const user = authenticatedUser(request, response)
    if (!user) return
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(404).json({ success: false, message: 'Task not found' })
    }
    if (
      !isRecord(request.body)
      || (request.body.status !== 'open' && request.body.status !== 'submitted')
    ) {
      return response.status(400).json({ success: false, message: 'Choose open or submitted status' })
    }

    const submitted = request.body.status === 'submitted'
    const task = await Task.findOneAndUpdate(
      { _id: request.params.id, student: user._id },
      {
        $set: {
          completed: submitted,
          status: request.body.status,
          submittedAt: submitted ? new Date() : null,
        },
      },
      { new: true, runValidators: true },
    )
    if (!task) return response.status(404).json({ success: false, message: 'Task not found' })
    return response.json({ success: true, task: serializeTask(task) })
  } catch (error) {
    return next(error)
  }
}

export async function deleteTask(request: Request, response: Response, next: NextFunction) {
  try {
    const user = authenticatedUser(request, response)
    if (!user) return
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(404).json({ success: false, message: 'Task not found' })
    }
    const task = await Task.findOneAndDelete({ _id: request.params.id, student: user._id })
    if (!task) return response.status(404).json({ success: false, message: 'Task not found' })
    return response.json({ success: true })
  } catch (error) {
    return next(error)
  }
}

export async function listEvents(_request: Request, response: Response, next: NextFunction) {
  try {
    const events = await CampusEvent.find({ startsAt: { $gte: new Date() } })
      .populate<{ createdBy: PopulatedCreator }>('createdBy', 'name')
      .sort({ startsAt: 1 })
      .limit(50)
      .lean()
    return response.json({ success: true, events: events.map(serializeEvent) })
  } catch (error) {
    return next(error)
  }
}

export async function createEvent(request: Request, response: Response, next: NextFunction) {
  try {
    const user = authenticatedUser(request, response)
    if (!user) return
    if (!isRecord(request.body)) {
      return response.status(400).json({ success: false, message: 'A JSON object is required' })
    }

    const { title, description = '', location = '', startsAt } = request.body
    const eventDate = parseEventDate(startsAt)
    if (typeof title !== 'string' || title.trim().length < 2 || title.trim().length > 100) {
      return response.status(400).json({ success: false, message: 'Event title must be between 2 and 100 characters' })
    }
    if (typeof description !== 'string' || description.trim().length > 500) {
      return response.status(400).json({ success: false, message: 'Event description must be 500 characters or fewer' })
    }
    if (typeof location !== 'string' || location.trim().length > 120) {
      return response.status(400).json({ success: false, message: 'Event location must be 120 characters or fewer' })
    }
    if (!eventDate || eventDate <= new Date()) {
      return response.status(400).json({ success: false, message: 'Choose a valid future event date and time' })
    }

    const event = await CampusEvent.create({
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      startsAt: eventDate,
      createdBy: user._id,
    })
    await event.populate<{ createdBy: PopulatedCreator }>('createdBy', 'name')
    return response.status(201).json({ success: true, event: serializeEvent(event as EventWithCreator) })
  } catch (error) {
    return next(error)
  }
}

export async function deleteEvent(request: Request, response: Response, next: NextFunction) {
  try {
    const user = authenticatedUser(request, response)
    if (!user) return
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(404).json({ success: false, message: 'Event not found' })
    }
    const event = await CampusEvent.findOneAndDelete({
      _id: request.params.id,
      createdBy: user._id,
    })
    if (!event) return response.status(404).json({ success: false, message: 'Event not found' })
    return response.json({ success: true })
  } catch (error) {
    return next(error)
  }
}
