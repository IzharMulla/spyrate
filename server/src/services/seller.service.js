import mongoose from 'mongoose';
import { Seller } from '../models/Seller.js';
import { Report } from '../models/Report.js';
import { AppError } from '../utils/AppError.js';
import { normalizeHandle, normalizePhone } from '../utils/normalize.js';
import { uploadEvidenceFiles } from './upload.service.js';
import { calculateRiskMetrics } from './risk.service.js';
import { generateSellerAiSummary } from './ai.service.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function searchSellers({ q = '', platform, riskLevel, limit = 20 }) {
  const filter = {};
  if (platform) filter.platform = platform;
  if (riskLevel) filter.riskLevel = riskLevel;

  const trimmed = q.trim();
  if (trimmed) {
    const safeRegex = new RegExp(escapeRegex(trimmed), 'i');
    const normHandle = normalizeHandle(trimmed);
    const normPhone = normalizePhone(trimmed);
    const digitQuery = trimmed.replace(/\D/g, '');
    const phoneSearch = normPhone || (digitQuery.length >= 4 ? digitQuery : undefined);

    const orClauses = [
      { businessName: safeRegex },
      { handle: safeRegex },
    ];
    if (normHandle) {
      orClauses.push({ normalizedHandle: new RegExp(escapeRegex(normHandle), 'i') });
    }
    if (phoneSearch) {
      orClauses.push({ normalizedPhone: new RegExp(escapeRegex(phoneSearch), 'i') });
    }
    filter.$or = orClauses;
  }

  return Seller.find(filter)
    .sort({ riskScore: -1, verifiedReportCount: -1, updatedAt: -1 })
    .limit(Math.min(Number(limit) || 20, 100));
}

export async function createSeller(payload, userId) {
  const normalizedHandle = normalizeHandle(payload.handle);
  const normalizedPhone = normalizePhone(payload.phone);

  if (payload.phone?.trim() && !normalizedPhone) {
    throw new AppError('Phone number must contain at least 7 digits', 400);
  }

  if (!normalizedHandle && !normalizedPhone) {
    throw new AppError('Provide at least a seller handle or phone number', 400);
  }

  // Prevent duplicates across normalized handle or phone
  const duplicateConditions = [];
  if (normalizedHandle) {
    duplicateConditions.push({ platform: payload.platform, normalizedHandle });
  }
  if (normalizedPhone) {
    duplicateConditions.push({ normalizedPhone });
  }

  const existing = await Seller.findOne({ $or: duplicateConditions });
  if (existing) {
    throw new AppError(
      'This seller already exists in SpyRate',
      409,
      { existingSellerId: existing._id }
    );
  }

  return Seller.create({
    businessName: payload.businessName,
    platform: payload.platform,
    handle: payload.handle?.trim() || undefined,
    normalizedHandle,
    phone: payload.phone?.trim() || undefined,
    normalizedPhone,
    category: payload.category || 'other',
    createdBy: userId,
  });
}

export async function getSellerProfile(sellerId) {
  const seller = await Seller.findById(sellerId);
  if (!seller) {
    throw new AppError('Seller not found', 404);
  }

  const [reports, statsAgg] = await Promise.all([
    Report.find({ seller: sellerId, status: 'verified' })
      .populate('reporter', 'name')
      .sort({ createdAt: -1 })
      .limit(30),
    Report.aggregate([
      {
        $match: {
          seller: new mongoose.Types.ObjectId(sellerId),
          status: 'verified',
        },
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          totalLoss: { $sum: '$amountLost' },
          avgLoss: { $avg: '$amountLost' },
        },
      },
      { $sort: { count: -1 } },
    ]),
  ]);

  const totalLoss = statsAgg.reduce((sum, row) => sum + (row.totalLoss || 0), 0);

  return {
    seller,
    reports,
    analytics: {
      totalLoss,
      categoryBreakdown: statsAgg,
    },
  };
}

export async function submitReport(sellerId, reporterId, payload, files) {
  const seller = await Seller.findById(sellerId);
  if (!seller) {
    throw new AppError('Seller not found', 404);
  }

  // Prevent spam: block multiple pending reports from the same user on the same seller
  const existingPending = await Report.findOne({
    seller: sellerId,
    reporter: reporterId,
    status: 'pending',
  });
  if (existingPending) {
    throw new AppError(
      'You already have a pending report for this seller awaiting moderation',
      409
    );
  }

  const evidenceUrls = await uploadEvidenceFiles(files);

  return Report.create({
    seller: sellerId,
    reporter: reporterId,
    type: payload.type,
    category: payload.type === 'positive_review' ? 'genuine_experience' : payload.category,
    amountLost: payload.type === 'positive_review' ? 0 : Number(payload.amountLost) || 0,
    description: payload.description,
    evidenceUrls,
    status: 'pending',
  });
}

export async function recalculateSellerIntelligence(sellerId) {
  const seller = await Seller.findById(sellerId);
  if (!seller) {
    throw new AppError('Seller not found', 404);
  }

  const verifiedReports = await Report.find({
    seller: sellerId,
    status: 'verified',
  }).sort({ createdAt: -1 });

  const metrics = calculateRiskMetrics(verifiedReports);
  seller.riskScore = metrics.riskScore;
  seller.riskLevel = metrics.riskLevel;
  seller.verifiedReportCount = metrics.verifiedReportCount;
  seller.positiveReviewCount = metrics.positiveReviewCount;

  if (seller.manualFlagged) {
    seller.verificationStatus = 'flagged';
  } else if (metrics.riskLevel === 'HIGH') {
    seller.verificationStatus = 'flagged';
  } else if (seller.verificationStatus === 'flagged') {
    seller.verificationStatus = 'unverified';
  }

  seller.aiSummary = await generateSellerAiSummary(seller, verifiedReports);
  await seller.save();

  return seller;
}
