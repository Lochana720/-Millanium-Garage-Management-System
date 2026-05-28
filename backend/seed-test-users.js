const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
require('dotenv').config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/millanium_werksatt');
    console.log('MongoDB connected');
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

// Create test user
const createTestUser = async () => {
  try {
    // Check if test user already exists
    const existingUser = await User.findOne({ email: 'customer@test.com' });
    
    if (existingUser) {
      console.log('Test customer already exists:', existingUser.email);
      return existingUser;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);

    // Create test customer
    const testCustomer = new User({
      firstName: 'Test',
      lastName: 'Customer',
      email: 'customer@test.com',
      password: hashedPassword,
      phone: '+49 123 456 7890',
      address: {
        street: '123 Test Street',
        city: 'Munich',
        state: 'Bavaria',
        zipCode: '80331',
        country: 'Germany'
      },
      role: 'customer',
      vehicles: [] // Start with empty vehicles array
    });

    await testCustomer.save();
    console.log('Test customer created successfully:', testCustomer.email);
    return testCustomer;
  } catch (error) {
    console.error('Error creating test user:', error);
  }
};

// Main function
const main = async () => {
  await connectDB();
  await createTestUser();
  
  // Also create test admin if it doesn't exist
  try {
    const existingAdmin = await User.findOne({ email: 'admin@test.com' });
    
    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);

      const testAdmin = new User({
        firstName: 'Test',
        lastName: 'Admin',
        email: 'admin@test.com',
        password: hashedPassword,
        phone: '+49 123 456 7891',
        address: {
          street: '456 Admin Street',
          city: 'Munich',
          state: 'Bavaria',
          zipCode: '80331',
          country: 'Germany'
        },
        role: 'admin',
        vehicles: []
      });

      await testAdmin.save();
      console.log('Test admin created successfully:', testAdmin.email);
    } else {
      console.log('Test admin already exists:', existingAdmin.email);
    }
  } catch (error) {
    console.error('Error creating test admin:', error);
  }
  
  console.log('Test users setup complete!');
  console.log('Customer: customer@test.com / password123');
  console.log('Admin: admin@test.com / admin123');
  
  process.exit(0);
};

main();
