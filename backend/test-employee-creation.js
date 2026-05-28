const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const Employee = require('./models/Employee');
const User = require('./models/User');

console.log('=== TESTING EMPLOYEE CREATION ===\n');
console.log('Environment Variables:');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('MONGODB_URI:', process.env.MONGODB_URI ? 'Set ✓' : 'Not Set ✗');
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Set ✓' : 'Not Set ✗');
console.log('\nConnecting to MongoDB...\n');

mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('✓ Connected to MongoDB Atlas');
    console.log('Database:', mongoose.connection.name);
    console.log('\n=== TESTING EMPLOYEE MODEL ===\n');

    // Test employee data
    const testEmployeeData = {
      firstName: 'Test',
      lastName: 'Employee',
      email: `test.employee.${Date.now()}@example.com`,
      phone: '1234567890',
      position: 'Technician',
      specialization: ['Engine Repair'],
      hourlyRate: 25,
      hireDate: new Date(),
      address: {
        street: '123 Test St',
        city: 'Test City',
        state: 'Test State',
        zipCode: '12345',
        country: 'Germany'
      }
    };

    console.log('Creating test employee...');
    console.log('Data:', JSON.stringify(testEmployeeData, null, 2));

    try {
      const employee = await Employee.create(testEmployeeData);
      console.log('\n✓ Employee created successfully!');
      console.log('Employee ID:', employee.employeeId);
      console.log('Employee _id:', employee._id);

      // Test user creation with skip policy
      console.log('\n=== TESTING USER MODEL WITH SKIP POLICY ===\n');
      
      const testPassword = 'TestPass123!@#';
      console.log('Creating user with password:', testPassword);
      
      const userAccount = new User({
        firstName: testEmployeeData.firstName,
        lastName: testEmployeeData.lastName,
        email: testEmployeeData.email,
        phone: testEmployeeData.phone,
        password: testPassword,
        role: 'employee',
        employeeId: employee.employeeId,
        address: testEmployeeData.address
      });

      userAccount._skipPasswordPolicy = true;
      await userAccount.save();

      console.log('✓ User account created successfully!');
      console.log('User ID:', userAccount._id);
      console.log('User Role:', userAccount.role);

      // Cleanup
      console.log('\n=== CLEANING UP TEST DATA ===\n');
      await Employee.findByIdAndDelete(employee._id);
      await User.findByIdAndDelete(userAccount._id);
      console.log('✓ Test data cleaned up');

      console.log('\n=== ALL TESTS PASSED ✓ ===\n');
      console.log('Employee creation should work now!');
      console.log('Please restart your backend server.\n');

    } catch (error) {
      console.error('\n✗ ERROR DURING TEST:');
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      
      if (error.name === 'ValidationError') {
        console.error('Validation errors:', Object.values(error.errors).map(e => e.message));
      }
      
      if (error.code === 11000) {
        console.error('Duplicate key error:', error.keyPattern);
      }
      
      console.error('\nFull error:', error);
    }

    await mongoose.connection.close();
    console.log('\nDatabase connection closed.');
    process.exit(0);
  })
  .catch(error => {
    console.error('✗ Failed to connect to MongoDB:');
    console.error('Error:', error.message);
    console.error('\nPlease check:');
    console.error('1. MONGODB_URI in .env file');
    console.error('2. MongoDB Atlas connection string');
    console.error('3. Internet connection');
    console.error('4. MongoDB Atlas IP whitelist');
    process.exit(1);
  });
