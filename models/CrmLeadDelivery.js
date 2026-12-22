import mongoose from 'mongoose';

const CrmLeadDeliverySchema = new mongoose.Schema(
  {
    registrationId: { type: mongoose.Schema.Types.ObjectId, index: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    attempts: { type: Number, default: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    lockedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    lastError: { type: String, default: '' },
  },
  { timestamps: true, versionKey: false }
);

CrmLeadDeliverySchema.index({ sentAt: 1, nextAttemptAt: 1 });

export default mongoose.models.CrmLeadDelivery ||
  mongoose.model('CrmLeadDelivery', CrmLeadDeliverySchema);
