import jwt from 'jsonwebtoken'
import type { NextFunction, Request, Response } from 'express'
import User from '../models/User.js'

export async function requireAuth(request: Request, response: Response, next: NextFunction) {
  const token = request.cookies?.campussphere_token
  if (!token) {
    return response.status(401).json({ success: false, message: 'Authentication required' })
  }

  try {
    const secret = process.env.JWT_SECRET
    if (!secret) throw new Error('JWT_SECRET is required before authenticating requests')
    const payload = jwt.verify(token, secret)
    if (typeof payload !== 'object' || !payload || typeof payload.sub !== 'string') {
      return response.status(401).json({ success: false, message: 'Invalid authentication token' })
    }

    const user = await User.findById(payload.sub)
    if (!user) {
      return response.status(401).json({ success: false, message: 'Authentication required' })
    }

    request.user = user
    return next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return response.status(401).json({ success: false, message: 'Session expired; please sign in again' })
    }
    return next(error)
  }
}

export function requireAdmin(request: Request, response: Response, next: NextFunction) {
  if (request.user?.role !== 'admin') {
    return response.status(403).json({ success: false, message: 'Administrator access required' })
  }
  return next()
}
