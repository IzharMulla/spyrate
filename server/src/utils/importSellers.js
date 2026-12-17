import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Seller } from '../models/Seller.js';
import { Report } from '../models/Report.js';
import { normalizeHandle, normalizePhone } from './normalize.js';
import { recalculateSellerIntelligence } from '../services/seller.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function getOrCreateSystemUsers() {
  let admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    admin = await User.create({
      name: 'SpyRate Moderator',
      email: 'admin@spyrate.dev',
      passwordHash: 'Admin@12345',
      role: 'admin',
    });
  }

  let reporter = await User.findOne({ email: 'user@spyrate.dev' });
  if (!reporter) {
    reporter = await User.create({
      name: 'Aarav Mehta',
      email: 'user@spyrate.dev',
      passwordHash: 'User@12345',
      role: 'user',
    });
  }

  return { admin, reporter };
}

async function importStores() {
  await connectDB();
  const { admin, reporter } = await getOrCreateSystemUsers();

  const dataPath = path.resolve(__dirname, '..', 'data', 'stores.json');
  const raw = await fs.readFile(dataPath, 'utf-8');
  const stores = JSON.parse(raw);

  let createdCount = 0;
  let skippedCount = 0;

  for (const item of stores) {
    const normalizedHandle = normalizeHandle(item.handle);
    const normalizedPhone = normalizePhone(item.phone);

    const dupChecks = [];
    if (normalizedHandle) {
      dupChecks.push({ platform: item.platform, normalizedHandle });
    }
    if (normalizedPhone) {
      dupChecks.push({ normalizedPhone });
    }

    const existing = dupChecks.length > 0 ? await Seller.findOne({ $or: dupChecks }) : null;
    if (existing) {
      skippedCount += 1;
      continue;
    }

    const seller = await Seller.create({
      businessName: item.businessName,
      platform: item.platform,
      handle: item.handle?.trim() || undefined,
      normalizedHandle,
      phone: item.phone?.trim() || undefined,
      normalizedPhone,
      category: item.category || 'other',
      verificationStatus: item.verificationStatus || 'unverified',
      createdBy: reporter._id,
    });

    const reports = Array.isArray(item.reports) ? item.reports : [];
    if (reports.length > 0) {
      await Report.insertMany(
        reports.map((rep) => ({
          seller: seller._id,
          reporter: reporter._id,
          type: rep.type || 'scam_report',
          category: rep.category,
          amountLost: Number(rep.amountLost) || 0,
          description: rep.description,
          status: rep.status || 'pending',
          reviewedBy: rep.status && rep.status !== 'pending' ? admin._id : null,
          reviewedAt: rep.status && rep.status !== 'pending' ? new Date() : null,
        }))
      );
    }

    await recalculateSellerIntelligence(seller._id);
    createdCount += 1;
  }

  const totalSellers = await Seller.countDocuments();
  console.log(
    `Import complete: ${createdCount} added, ${skippedCount} skipped (already existed). Total sellers in DB: ${totalSellers}`
  );

  await mongoose.disconnect();
}

importStores().catch((err) => {
  console.error('Import failed:', err);
  process.exit(1);
});
