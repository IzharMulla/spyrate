import mongoose from 'mongoose';

const sellerSchema = new mongoose.Schema(
  {
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    platform: {
      type: String,
      enum: ['instagram', 'whatsapp', 'telegram', 'website', 'other'],
      required: true,
    },
    handle: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    normalizedHandle: {
      type: String,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 30,
    },
    normalizedPhone: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      enum: ['fashion', 'electronics', 'digital_services', 'beauty', 'other'],
      default: 'other',
    },
    verificationStatus: {
      type: String,
      enum: ['unverified', 'verified', 'flagged'],
      default: 'unverified',
    },
    manualFlagged: {
      type: Boolean,
      default: false,
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    riskLevel: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH'],
      default: 'LOW',
    },
    verifiedReportCount: {
      type: Number,
      default: 0,
    },
    positiveReviewCount: {
      type: Number,
      default: 0,
    },
    aiSummary: {
      summary: { type: String, default: '' },
      redFlags: { type: [String], default: [] },
      source: { type: String, enum: ['gemini', 'rule_fallback', ''], default: '' },
      updatedAt: { type: Date },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true }
);

// Partial unique index: prevents duplicate (platform, normalizedHandle)
// while still allowing phone-only sellers without a handle.
sellerSchema.index(
  { platform: 1, normalizedHandle: 1 },
  {
    unique: true,
    partialFilterExpression: { normalizedHandle: { $type: 'string' } },
  }
);

sellerSchema.index({ normalizedPhone: 1 });
sellerSchema.index({ riskScore: -1 });
sellerSchema.index({
  businessName: 'text',
  handle: 'text',
  normalizedHandle: 'text',
  normalizedPhone: 'text',
});

export const Seller = mongoose.model('Seller', sellerSchema);
