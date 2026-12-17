import { Report } from '../models/Report.js';
import { Seller } from '../models/Seller.js';
import { AppError } from '../utils/AppError.js';
import { recalculateSellerIntelligence } from './seller.service.js';

export async function listModerationReports({ status = 'pending' }) {
  const allowedStatuses = ['pending', 'verified', 'rejected'];
  const safeStatus = allowedStatuses.includes(status) ? status : 'pending';

  return Report.find({ status: safeStatus })
    .populate('seller', 'businessName platform handle phone riskScore riskLevel')
    .populate('reporter', 'name email')
    .populate('reviewedBy', 'name')
    .sort({ createdAt: safeStatus === 'pending' ? 1 : -1 })
    .limit(50);
}

export async function moderateReport(reportId, adminId, { decision, moderationNote = '' }) {
  const report = await Report.findById(reportId);
  if (!report) {
    throw new AppError('Report not found', 404);
  }

  if (report.status !== 'pending') {
    throw new AppError(`Report has already been ${report.status}`, 409);
  }

  report.status = decision;
  report.reviewedBy = adminId;
  report.reviewedAt = new Date();
  report.moderationNote = moderationNote;
  await report.save();

  const updatedSeller = await recalculateSellerIntelligence(report.seller);
  return { report, seller: updatedSeller };
}

export async function updateSellerStatus(sellerId, verificationStatus) {
  const seller = await Seller.findByIdAndUpdate(
    sellerId,
    {
      verificationStatus,
      manualFlagged: verificationStatus === 'flagged',
    },
    { new: true, runValidators: true }
  );
  if (!seller) {
    throw new AppError('Seller not found', 404);
  }
  return seller;
}
