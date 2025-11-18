import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const setupUploads = () => {
  try {
    const uploadPath = path.join(__dirname, '../uploads');
    
    console.log('📁 Setting up uploads directory...');
    console.log('Target path:', uploadPath);
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
      console.log('✅ Uploads directory created successfully');
    } else {
      console.log('✅ Uploads directory already exists');
    }
    
    // Create .gitkeep to preserve directory in git
    const gitkeepPath = path.join(uploadPath, '.gitkeep');
    if (!fs.existsSync(gitkeepPath)) {
      fs.writeFileSync(gitkeepPath, '');
      console.log('✅ .gitkeep file created');
    }
    
    // Test write permissions
    const testFile = path.join(uploadPath, 'test-write-permission.txt');
    fs.writeFileSync(testFile, 'This is a test file for write permissions');
    fs.unlinkSync(testFile);
    console.log('✅ Write permissions confirmed');
    
    console.log('🎉 Uploads directory setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Uploads directory setup failed:');
    console.error('Error:', error.message);
    process.exit(1);
  }
};

// Run the setup
setupUploads();