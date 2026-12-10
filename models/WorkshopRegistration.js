import mongoose from 'mongoose';

const WorkshopRegistrationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 320 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    situation: { type: String, trim: true, maxlength: 120, default: '' },
    hoursPerWeek: { type: String, trim: true, maxlength: 80, default: '' },
    adsBudget: { type: String, trim: true, maxlength: 200, default: '' },
    currentRevenue: { type: String, trim: true, maxlength: 80, default: '' },
    desiredRevenue: { type: String, trim: true, maxlength: 80, default: '' },
    upfrontInvestment: { type: String, trim: true, maxlength: 200, default: '' },
    background: { type: String, trim: true, maxlength: 2000, default: '' },
    interestReason: { type: String, trim: true, maxlength: 2000, default: '' },
    answers: { type: mongoose.Schema.Types.Mixed, default: {} },
    submittedAt: { type: Date, required: true, default: Date.now, index: true },
  },
  { timestamps: true, versionKey: false }
);

WorkshopRegistrationSchema.index({ createdAt: -1 });

export default mongoose.models.WorkshopRegistration ||
  mongoose.model('WorkshopRegistration', WorkshopRegistrationSchema);
