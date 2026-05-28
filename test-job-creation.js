const axios = require('axios');

// Test job creation with a simple payload
async function testJobCreation() {
  const API_URL = 'http://localhost:5000/api';
  
  try {
    console.log('Testing job creation...');

    // First, let's test with minimal required data
    const jobData = {
      vehicle: {
        make: 'Toyota',
        model: 'Camry', 
        year: 2020,
        licensePlate: 'ABC-123'
      },
      serviceType: 'Oil Change',
      description: 'Regular oil change and maintenance'
    };

    console.log('Sending job data:', JSON.stringify(jobData, null, 2));

    // This will fail because we don't have auth token, but we'll see the validation
    const response = await axios.post(`${API_URL}/jobs`, jobData, {
      headers: {
        'Content-Type': 'application/json'
      }
    });

    console.log('Success:', response.data);

  } catch (error) {
    console.log('Expected error (no auth):', error.response?.data || error.message);
    
    // Let's also test the route directly without auth to see structure
    console.log('\nTesting route accessibility...');
    try {
      const testResponse = await axios.get(`${API_URL}/jobs`);
    } catch (authError) {
      console.log('Route response:', authError.response?.data);
    }
  }
}

testJobCreation();
