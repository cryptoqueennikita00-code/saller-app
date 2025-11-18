import mongoose from 'mongoose';
import User from '../models/User.js';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const initializeDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ecommerce');
    console.log('✅ Connected to database');
    
    // Check if super admin exists
    const superAdminExists = await User.findOne({ role: 'super_admin' });
    
    if (!superAdminExists) {
      const superAdmin = new User({
        name: 'Super Admin',
        email: 'cryptokingmiracle@gmail.com',
        password: 'Mldl761817.',
        role: 'super_admin'
      });
      
      await superAdmin.save();
      console.log('✅ Super Admin created: superadmin@example.com / admin123');
    } else {
      console.log('✅ Super Admin already exists');
    }
    
    // Create uploads directory
    const uploadPath = process.env.UPLOAD_PATH || './uploads';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
      console.log('✅ Uploads directory created');
    }
    
    console.log('✅ Database initialization completed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
};

initializeDB();