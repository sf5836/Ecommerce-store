/**
 * Create an admin user (development helper)
 * Usage: node createAdmin.js
 * Reads ADMIN_EMAIL and ADMIN_PASS from env or uses defaults below.
 */
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '.env') });

const connectDB = require('./config/db');
const User = require('./models/User');

const run = async () => {
  try {
    await connectDB();
    const email = process.env.ADMIN_EMAIL || 'admin@technova.local';
    const pass = process.env.ADMIN_PASS || 'Admin123!';

    let user = await User.findOne({ email });
    if (user) {
      user.role = 'admin';
      await user.save();
      console.log('Updated existing user to admin:', email);
      process.exit(0);
    }

    user = new User({ name: 'Admin', email, password: pass, role: 'admin' });
    await user.save();
    console.log('Created admin user:', email, 'password:', pass);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

run();
