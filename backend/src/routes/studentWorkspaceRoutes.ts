import { Router } from 'express'
import {
  createEvent,
  createTask,
  deleteEvent,
  deleteTask,
  listEvents,
  listTasks,
  updateTask,
} from '../controllers/studentWorkspaceController.js'
import { requireAuth } from '../middleware/auth.js'

const router = Router()
router.use(requireAuth)

router.get('/tasks', listTasks)
router.post('/tasks', createTask)
router.patch('/tasks/:id', updateTask)
router.delete('/tasks/:id', deleteTask)

router.get('/events', listEvents)
router.post('/events', createEvent)
router.delete('/events/:id', deleteEvent)

export default router
