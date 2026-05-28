// Test job creation to identify the error
const axios = require('axios');

async function testJobCreation() {
  try {
    console.log('Testing basic job creation...');
    
    // First test: Create a simple job without authentication (should fail with 401)
    try {
      const response = await axios.post('http://localhost:5000/api/jobs', {
        title: 'Test Job',
        description: 'Test description',
        serviceType: 'Oil Change',
        customer: '507f1f77bcf86cd799439011', // Fake ObjectId
        vehicle: {
          make: 'Toyota',
          model: 'Camry',
          year: 2020,
          licensePlate: 'TEST-123'
        }
      });
      console.log('❌ Unexpected: Job created without authentication');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Expected: Authentication required');
      } else {
        console.log('❌ Unexpected error:', error.response?.data || error.message);
      }
    }

    // Test server connection
    try {
      const response = await axios.get('http://localhost:5000/api/health');
      console.log('✅ Server is reachable');
    } catch (error) {
      console.log('❌ Server connection error:', error.message);
    }

  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

testJobCreation();
