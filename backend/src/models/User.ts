import mongoose, { type HydratedDocument, type Model } from 'mongoose'
import bcrypt from 'bcryptjs'

export type UserRole = 'student' | 'admin'
export type UserAccentColor = 'violet' | 'blue' | 'cyan' | 'emerald'

export interface SafeUser {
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
  accentColor: UserAccentColor
  showUpcomingTasks: boolean
  showCampusEvents: boolean
  createdAt: Date
}

export interface UserRecord {
  name: string
  email: string
  password: string
  role: UserRole
  university: string
  major: string
  semester: string
  bio: string
  avatarUrl: string
  avatarPreset: string
  coverImageUrl: string
  dashboardTitle: string
  accentColor: UserAccentColor
  showUpcomingTasks: boolean
  showCampusEvents: boolean
  createdAt: Date
  updatedAt: Date
}

interface UserMethods {
  comparePassword(password: string): Promise<boolean>
  toSafeJSON(): SafeUser
}

type UserModel = Model<UserRecord, object, UserMethods>

const userSchema = new mongoose.Schema<UserRecord, UserModel, UserMethods>({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 80,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  },
  password: {
    type: String,
    required: true,
    minlength: 8,
    select: false,
  },
  role: {
    type: String,
    enum: ['student', 'admin'],
    default: 'student',
    immutable: true,
  },
  university: { type: String, trim: true, maxlength: 120, default: '' },
  major: { type: String, trim: true, maxlength: 120, default: '' },
  semester: { type: String, trim: true, maxlength: 40, default: '' },
  bio: { type: String, trim: true, maxlength: 500, default: '' },
  avatarUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  avatarPreset: {
    type: String,
    enum: [
      'student-01', 'student-02', 'student-03', 'student-04', 'student-06', 'student-07', 'student-08',
      'campus-owl', 'student-explorer', 'global-scholar',
      'lion', 'aurora-guardian', 'solar-mech',
      'luna', 'noah', 'zara', 'kai', 'aria', 'leo', 'mira', 'eli', 'ivy',
      'neon-ronin', 'glitch-idol', 'oni-protocol', 'chrome-ghost',
      'starblade', 'cyber-viper', 'night-racer', 'nova-zero', 'crimson-byte',
      'cosmos', 'alien', 'robot', 'wizard', 'ninja', 'astronaut',
      'demon', 'cyborg', 'fairy', 'pirate', 'gamer', 'phoenix',
      'coral', 'mint', 'violet', 'sunset', 'sky',
    ],
    default: 'student-01',
  },
  coverImageUrl: { type: String, trim: true, maxlength: 2048, default: '' },
  dashboardTitle: { type: String, trim: true, maxlength: 80, default: 'My Student Dashboard' },
  accentColor: { type: String, enum: ['violet', 'blue', 'cyan', 'emerald'], default: 'violet' },
  showUpcomingTasks: { type: Boolean, default: true },
  showCampusEvents: { type: Boolean, default: true },
}, { timestamps: true })

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, 12)
})

userSchema.methods.comparePassword = function comparePassword(password: string) {
  return bcrypt.compare(password, this.password)
}

userSchema.methods.toSafeJSON = function toSafeJSON(): SafeUser {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    university: this.university,
    major: this.major,
    semester: this.semester,
    bio: this.bio,
    avatarUrl: this.avatarUrl,
    avatarPreset: this.avatarPreset,
    coverImageUrl: this.coverImageUrl,
    dashboardTitle: this.dashboardTitle,
    accentColor: this.accentColor,
    showUpcomingTasks: this.showUpcomingTasks,
    showCampusEvents: this.showCampusEvents,
    createdAt: this.createdAt,
  }
}

export type UserDocument = HydratedDocument<UserRecord, UserMethods>

const User = mongoose.model<UserRecord, UserModel>('User', userSchema)
export default User
