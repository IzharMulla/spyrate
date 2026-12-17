import { Router } from 'express';
import { z } from 'zod';
import {
  getModerationQueue,
  reviewReport,
  setSellerVerification,
} from '../controllers/admin.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody } from '../middleware/validate.middleware.js';

const router = Router();

// Every admin route requires BOTH a valid JWT AND admin role
router.use(requireAuth, requireRole('admin'));

const reviewSchema = z.object({
  decision: z.enum(['verified', 'rejected']),
  moderationNote: z.string().trim().max(300).optional(),
});

const verifySellerSchema = z.object({
  verificationStatus: z.enum(['unverified', 'verified', 'flagged']),
});

router.get('/reports', getModerationQueue);
router.patch('/reports/:reportId', validateBody(reviewSchema), reviewReport);
router.patch('/sellers/:sellerId/verification', validateBody(verifySellerSchema), setSellerVerification);

export default router;
