import mongoose, { type Types } from 'mongoose'

export interface CampusEventRecord {
  title: string
  description: string
  location: string
  startsAt: Date
  createdBy: Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const campusEventSchema = new mongoose.Schema<CampusEventRecord>({
  title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  location: { type: String, trim: true, maxlength: 120, default: '' },
  startsAt: { type: Date, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true })

campusEventSchema.index({ startsAt: 1 })

const CampusEvent = mongoose.model<CampusEventRecord>('CampusEvent', campusEventSchema)
export default CampusEvent
