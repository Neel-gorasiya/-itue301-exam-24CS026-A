const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
if (!process.env.MONGO_URI) {
  require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
}
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Doctor = require('../models/Doctor');
const User = require('../models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Nair',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Rohan Kulkarni',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
  {
    name: 'Dr. Sneha Deshmukh',
    specialization: 'Orthopedics',
    consultationFee: 700,
    isAvailable: false,
  },
];

async function seed() {
  await connectDB();

  for (const doc of SEED_DOCTORS) {
    await Doctor.findOneAndUpdate(
      { name: doc.name, specialization: doc.specialization },
      { $set: doc },
      { upsert: true, new: true, runValidators: true }
    );
  }
  console.log(`Seeded ${SEED_DOCTORS.length} doctors (including 1 unavailable doctor).`);

  // Securely seed test accounts via CLI only (never via public registration endpoint)
  const demoUsers = [
    {
      name: 'Dr. Aarav Mehta',
      email: 'doctor@medislot.com',
      passwordPlain: 'Doctor@123',
      phone: '9876543210',
      role: 'doctor',
    },
    {
      name: 'Neha Sharma',
      email: 'patient@medislot.com',
      passwordPlain: 'Patient@123',
      phone: '9123456780',
      role: 'patient',
    },
  ];

  for (const account of demoUsers) {
    const existing = await User.findOne({ email: account.email });
    if (!existing) {
      const hashedPassword = await bcrypt.hash(account.passwordPlain, 10);
      await User.create({
        name: account.name,
        email: account.email,
        password: hashedPassword,
        phone: account.phone,
        role: account.role,
      });
      console.log(`Created ${account.role} account: ${account.email}`);
    } else {
      console.log(`Account already exists: ${account.email}`);
    }
  }

  await mongoose.disconnect();
  console.log('Seed completed.');
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
