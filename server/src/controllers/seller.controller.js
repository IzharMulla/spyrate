import { asyncHandler } from '../utils/asyncHandler.js';
import * as sellerService from '../services/seller.service.js';

export const searchSellers = asyncHandler(async (req, res) => {
  const { q, platform, riskLevel, limit } = req.validatedQuery;
  const sellers = await sellerService.searchSellers({ q, platform, riskLevel, limit });
  res.status(200).json({ success: true, sellers });
});

export const createSeller = asyncHandler(async (req, res) => {
  const seller = await sellerService.createSeller(req.body, req.user._id);
  res.status(201).json({ success: true, seller });
});

export const getSellerProfile = asyncHandler(async (req, res) => {
  const data = await sellerService.getSellerProfile(req.params.id);
  res.status(200).json({ success: true, ...data });
});

export const submitSellerReport = asyncHandler(async (req, res) => {
  const report = await sellerService.submitReport(
    req.params.id,
    req.user._id,
    req.body,
    req.files
  );
  res.status(201).json({
    success: true,
    message: 'Report submitted and queued for moderation',
    report,
  });
});
