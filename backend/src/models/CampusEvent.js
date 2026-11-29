import mongoose from 'mongoose';
const campusEventSchema = new mongoose.Schema({
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    startsAt: { type: Date, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
campusEventSchema.index({ startsAt: 1 });
const CampusEvent = mongoose.model('CampusEvent', campusEventSchema);
export default CampusEvent;
