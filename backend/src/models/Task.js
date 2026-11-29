import mongoose from 'mongoose';
const taskSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    dueDate: { type: Date, default: null },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    completed: { type: Boolean, default: false },
    status: { type: String, enum: ['open', 'submitted'], default: 'open' },
    submittedAt: { type: Date, default: null },
}, { timestamps: true });
taskSchema.index({ student: 1, completed: 1, dueDate: 1 });
const Task = mongoose.model('Task', taskSchema);
export default Task;
