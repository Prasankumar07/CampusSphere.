import { createContext } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type { UserProfile } from '../types'

export interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  serviceError: string
  setUser: Dispatch<SetStateAction<UserProfile | null>>
  clearServiceError: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export default AuthContext
