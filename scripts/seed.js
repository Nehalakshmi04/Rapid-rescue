// Creates an admin account plus optional demo data.
//   npm run seed           -> admin only
//   npm run seed -- --demo -> admin + demo help seeker + 5 verified volunteers
const mongoose = require('mongoose');
const config = require('../config');
const connectDB = require('../config/db');
const User = require('../models/User');

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@rapidrescue.app';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin@123';
const DEMO_PASSWORD = 'Demo@123';

// Demo volunteers placed around central Bengaluru.
const CENTER = { lat: 12.9716, lng: 77.5946 };
const VOLUNTEERS = [
  { name: 'Arjun Mehta', domains: ['accident', 'medical'], d: [0.006, 0.004], vehicleType: 'Bike' },
  { name: 'Kavya Nair', domains: ['womenSafety', 'elderly'], d: [-0.008, 0.007], vehicleType: 'Scooter' },
  { name: 'Rohan Das', domains: ['fire', 'accident'], d: [0.012, -0.009], vehicleType: 'Car' },
  { name: 'Sneha Iyer', domains: ['medical', 'elderly'], d: [-0.004, -0.012], vehicleType: 'Car' },
  { name: 'Imran Khan', domains: [], d: [0.018, 0.015], vehicleType: 'Bike' }
];

async function upsertUser(data, password) {
  let user = await User.findOne({ email: data.email });
  if (!user) user = new User({ ...data, password });
  else Object.assign(user, data);
  await user.save();
  return user;
}

(async () => {
  await connectDB();

  await upsertUser({
    name: 'Platform Admin', email: ADMIN_EMAIL, phoneNumber: '+910000000000',
    userType: 'admin', isVerified: true, verificationStatus: 'notRequired'
  }, ADMIN_PASSWORD);
  console.log(`Admin ready: ${ADMIN_EMAIL} / ${process.env.ADMIN_PASSWORD ? '(ADMIN_PASSWORD from .env)' : ADMIN_PASSWORD}`);

  if (process.argv.includes('--demo')) {
    await upsertUser({
      name: 'Demo Requester', email: 'seeker@rapidrescue.app', phoneNumber: '+919000000001',
      userType: 'helpSeeker', isVerified: true
    }, DEMO_PASSWORD);

    for (const [i, v] of VOLUNTEERS.entries()) {
      const user = await upsertUser({
        name: v.name,
        email: `volunteer${i + 1}@rapidrescue.app`,
        phoneNumber: `+91900000010${i}`,
        userType: 'volunteer', isVerified: true, verificationStatus: 'approved',
        domains: v.domains, vehicleType: v.vehicleType, isAvailable: true, activeRequest: null
      }, DEMO_PASSWORD);
      user.setLocation(CENTER.lat + v.d[0], CENTER.lng + v.d[1]);
      await user.save();
    }
    console.log(`Demo users ready (password ${DEMO_PASSWORD}): seeker@rapidrescue.app, volunteer1..5@rapidrescue.app`);
  }

  await mongoose.disconnect();
  console.log(`Done (${config.mongoUri.replace(/\/\/.*@/, '//***@')})`);
})().catch(err => {
  console.error(err);
  process.exit(1);
});
