import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  searchSellers,
  createSeller,
  getSellerProfile,
  submitSellerReport,
} from '../controllers/seller.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validateBody, validateQuery } from '../middleware/validate.middleware.js';
import { uploadEvidenceMiddleware } from '../middleware/upload.middleware.js';

const router = Router();

const emptyToUndefined = (val) => (val === '' ? undefined : val);

const searchQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  platform: z.preprocess(
    emptyToUndefined,
    z.enum(['instagram', 'whatsapp', 'telegram', 'website', 'other']).optional()
  ),
  riskLevel: z.preprocess(
    emptyToUndefined,
    z.enum(['LOW', 'MEDIUM', 'HIGH']).optional()
  ),
  limit: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1).max(100).optional()
  ),
});

const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Report rate limit exceeded. Try again shortly.' },
});

const createSellerSchema = z.object({
  businessName: z.string().trim().min(2).max(100),
  platform: z.enum(['instagram', 'whatsapp', 'telegram', 'website', 'other']),
  handle: z.string().trim().max(100).optional(),
  phone: z.string().trim().max(30).optional(),
  category: z
    .enum(['fashion', 'electronics', 'digital_services', 'beauty', 'other'])
    .optional(),
});

const submitReportSchema = z.object({
  type: z.enum(['scam_report', 'positive_review']).default('scam_report'),
  category: z.enum([
    'non_delivery',
    'fake_product',
    'blocked_after_payment',
    'fake_tracking',
    'impersonation',
    'genuine_experience',
  ]),
  amountLost: z.coerce.number().min(0).max(10000000).default(0),
  description: z.string().trim().min(15).max(2000),
});

router.get('/search', validateQuery(searchQuerySchema), searchSellers);
router.get('/:id', getSellerProfile);
router.post('/', requireAuth, validateBody(createSellerSchema), createSeller);

// Multer runs BEFORE validateBody so multipart form text fields populate req.body
router.post(
  '/:id/reports',
  requireAuth,
  reportLimiter,
  uploadEvidenceMiddleware,
  validateBody(submitReportSchema),
  submitSellerReport
);

export default router;
