import { asyncHandler } from '../utils/asyncHandler.js';
import * as adminService from '../services/admin.service.js';

export const getModerationQueue = asyncHandler(async (req, res) => {
  const reports = await adminService.listModerationReports({ status: req.query.status });
  res.status(200).json({ success: true, reports });
});

export const reviewReport = asyncHandler(async (req, res) => {
  const result = await adminService.moderateReport(
    req.params.reportId,
    req.user._id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: `Report marked as ${req.body.decision}`,
    ...result,
  });
});

export const setSellerVerification = asyncHandler(async (req, res) => {
  const seller = await adminService.updateSellerStatus(
    req.params.sellerId,
    req.body.verificationStatus
  );
  res.status(200).json({ success: true, seller });
});
