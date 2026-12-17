import mongoose from 'mongoose';

const reportSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: true,
      index: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['scam_report', 'positive_review'],
      default: 'scam_report',
    },
    category: {
      type: String,
      enum: [
        'non_delivery',
        'fake_product',
        'blocked_after_payment',
        'fake_tracking',
        'impersonation',
        'genuine_experience',
      ],
      required: true,
    },
    amountLost: {
      type: Number,
      min: 0,
      default: 0,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [15, 'Please provide at least 15 characters of detail'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    evidenceUrls: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    moderationNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { timestamps: true }
);

// Fast lookup of pending moderation queue and seller report feeds
reportSchema.index({ seller: 1, status: 1, createdAt: -1 });
reportSchema.index({ status: 1, createdAt: 1 });

export const Report = mongoose.model('Report', reportSchema);
