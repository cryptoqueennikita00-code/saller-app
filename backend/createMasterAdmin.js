// createMasterAdmin.js - FINAL FIXED VERSION
import mongoose from 'mongoose';
import User from './models/User.js';
import dotenv from 'dotenv';

dotenv.config();

const createMasterAdmin = async () => {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGODB_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });

        console.log('🔗 Connected to MongoDB');

        // Check if master admin already exists
        const existingAdmin = await User.findOne({ email: '' });
        if (existingAdmin) {
            console.log('✅ Master admin already exists:', existingAdmin.email);
            return process.exit(0);
        }

        // ✅ Use PLAIN PASSWORD — model will hash it automatically
        const masterAdmin = new User({
            name: 'Master Administrator',
            email: 'joke@gmail.com',
            password: 'Mrjokegood', // plain text, auto-hashed by the pre-save hook
            role: 'super_admin',
            phone: '+124811626075',
            isActive: true
        });

        await masterAdmin.save();

        console.log('✅ Master admin created successfully!');
        console.log('📧 Email: joke@gmail.com');
        console.log('🔑 Password: Mrjokegood');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating master admin:', error);
        process.exit(1);
    }
};

createMasterAdmin();
