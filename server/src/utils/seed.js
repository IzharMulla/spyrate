import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Seller } from '../models/Seller.js';
import { Report } from '../models/Report.js';
import { normalizeHandle, normalizePhone } from './normalize.js';
import { recalculateSellerIntelligence } from '../services/seller.service.js';

async function seed() {
  await connectDB();

  await Promise.all([
    Report.deleteMany({}),
    Seller.deleteMany({}),
    User.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'SpyRate Moderator',
    email: 'admin@spyrate.dev',
    passwordHash: 'Admin@12345',
    role: 'admin',
  });

  const reporter = await User.create({
    name: 'Aarav Mehta',
    email: 'user@spyrate.dev',
    passwordHash: 'User@12345',
    role: 'user',
  });

  const secondReporter = await User.create({
    name: 'Priya Sharma',
    email: 'priya@spyrate.dev',
    passwordHash: 'User@12345',
    role: 'user',
  });

  const luxBags = await Seller.create({
    businessName: 'Lux Bags Thrift Hub',
    platform: 'instagram',
    handle: '@Lux_Bags.Official',
    normalizedHandle: normalizeHandle('@Lux_Bags.Official'),
    phone: '+91 98765-43210',
    normalizedPhone: normalizePhone('+91 98765-43210'),
    category: 'fashion',
    createdBy: reporter._id,
  });

  const techDeals = await Seller.create({
    businessName: 'FastDrop Gadgets',
    platform: 'telegram',
    handle: '@FastDrop_Deals',
    normalizedHandle: normalizeHandle('@FastDrop_Deals'),
    category: 'electronics',
    createdBy: reporter._id,
  });

  const handloom = await Seller.create({
    businessName: 'Kala Loom Studio',
    platform: 'instagram',
    handle: '@kalaloom_studio',
    normalizedHandle: normalizeHandle('@kalaloom_studio'),
    phone: '+91 98111-22334',
    normalizedPhone: normalizePhone('+91 98111-22334'),
    category: 'fashion',
    verificationStatus: 'verified',
    createdBy: secondReporter._id,
  });

  await Report.insertMany([
    {
      seller: luxBags._id,
      reporter: reporter._id,
      type: 'scam_report',
      category: 'blocked_after_payment',
      amountLost: 4200,
      description: 'Paid Rs. 4,200 via UPI for a tote bag. Seller stopped replying and blocked my Instagram account.',
      status: 'verified',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
    {
      seller: luxBags._id,
      reporter: secondReporter._id,
      type: 'scam_report',
      category: 'non_delivery',
      amountLost: 3500,
      description: 'Order promised in 4 days. Over 3 weeks passed with fake excuses and no courier slip.',
      status: 'verified',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
    {
      seller: techDeals._id,
      reporter: reporter._id,
      type: 'scam_report',
      category: 'fake_tracking',
      amountLost: 2400,
      description: 'Shared an invalid BlueDart AWB number that never activated after UPI transfer.',
      status: 'verified',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
    {
      seller: techDeals._id,
      reporter: secondReporter._id,
      type: 'scam_report',
      category: 'fake_product',
      amountLost: 1500,
      description: 'Sent a cheap clone earbuds box instead of the sealed unit advertised on Telegram.',
      status: 'pending',
    },
    {
      seller: handloom._id,
      reporter: reporter._id,
      type: 'positive_review',
      category: 'genuine_experience',
      amountLost: 0,
      description: 'Delivered handwoven kurta on time with proper GST invoice and genuine tracking.',
      status: 'verified',
      reviewedBy: admin._id,
      reviewedAt: new Date(),
    },
  ]);

  await Promise.all([
    recalculateSellerIntelligence(luxBags._id),
    recalculateSellerIntelligence(techDeals._id),
    recalculateSellerIntelligence(handloom._id),
  ]);

  console.log('Seeded SpyRate demo data:');
  console.log('  Admin -> admin@spyrate.dev / Admin@12345');
  console.log('  User  -> user@spyrate.dev  / User@12345');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
