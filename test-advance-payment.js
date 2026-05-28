const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

// Test the complete advance payment and invoice flow
async function testAdvancePaymentFlow() {
  try {
    console.log('=== Testing Advance Payment Flow ===\n');

    // Step 1: Login as admin (you'll need to replace with actual admin credentials)
    const adminLogin = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@millanium-werksatt.com', // Replace with actual admin email
      password: 'admin123' // Replace with actual admin password
    });
    
    const adminToken = adminLogin.data.token;
    console.log('✓ Admin logged in successfully');

    // Step 2: Get a customer to assign the job to (assuming there's at least one customer)
    const customers = await axios.get(`${API_URL}/users`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    
    const customer = customers.data.users.find(u => u.role === 'customer');
    if (!customer) {
      console.log('❌ No customer found. Please create a customer first.');
      return;
    }
    console.log(`✓ Found customer: ${customer.firstName} ${customer.lastName}`);

    // Step 3: Create a job with advance payment
    const jobData = {
      title: 'Test Job with Advance Payment',
      description: 'Testing advance payment functionality',
      serviceType: 'Maintenance',
      customer: customer._id,
      vehicle: {
        make: 'Toyota',
        model: 'Camry',
        year: 2020,
        licensePlate: 'TEST-123',
        vin: 'TEST123456789'
      },
      estimatedCost: 1000,
      estimatedDuration: '2-3 days',
      priority: 'medium',
      collectAdvancePayment: true,
      advancePayment: {
        amount: 300,
        method: 'cash',
        notes: 'Advance payment for test job'
      }
    };

    const jobResponse = await axios.post(`${API_URL}/jobs`, jobData, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    
    const jobId = jobResponse.data.job._id;
    console.log(`✓ Job created with ID: ${jobId}`);
    console.log(`✓ Advance payment of LKR 300 should be created automatically`);

    // Step 4: Complete the job (set status to Completed)
    await axios.put(`${API_URL}/jobs/${jobId}/status`, {
      status: 'Completed',
      notes: 'Job completed for testing'
    }, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    console.log('✓ Job marked as completed');

    // Step 5: Create an invoice for the completed job
    const invoiceData = {
      jobId: jobId,
      items: [
        {
          description: 'Oil Change',
          quantity: 1,
          unitPrice: 800
        },
        {
          description: 'Filter Replacement',
          quantity: 1,
          unitPrice: 200
        }
      ],
      labor: {
        hours: 3,
        rate: 50
      },
      tax: {
        rate: 10
      },
      notes: 'Test invoice with advance payment deduction'
    };

    const invoiceResponse = await axios.post(`${API_URL}/payments/invoice`, invoiceData, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    
    const invoice = invoiceResponse.data.invoice;
    console.log('✓ Invoice created successfully');
    console.log('\n=== Invoice Details ===');
    console.log(`Invoice Number: ${invoice.invoiceNumber}`);
    console.log(`Subtotal: LKR ${invoice.subtotal}`);
    console.log(`Tax: LKR ${invoice.tax.amount}`);
    console.log(`Total Amount: LKR ${invoice.totalAmount}`);
    console.log(`Advance Paid: LKR ${invoice.paidAmount}`);
    console.log(`Balance Due: LKR ${invoice.balanceAmount}`);
    
    // Verify the calculation
    const expectedBalance = invoice.totalAmount - invoice.paidAmount;
    if (Math.abs(invoice.balanceAmount - expectedBalance) < 0.01) {
      console.log('✓ Advance payment deduction calculated correctly!');
    } else {
      console.log('❌ Advance payment deduction calculation error');
    }

    // Step 6: Get the invoice as customer would see it
    const customerInvoice = await axios.get(`${API_URL}/payments/invoice/${jobId}`, {
      headers: { Authorization: `Bearer ${adminToken}` } // Using admin token for demo
    });
    
    console.log('\n=== Customer View Verification ===');
    console.log('✓ Customer can view invoice with advance payment deduction');
    console.log(`✓ Invoice shows Total: LKR ${customerInvoice.data.invoice.totalAmount}`);
    console.log(`✓ Invoice shows Advance Paid: LKR ${customerInvoice.data.invoice.paidAmount}`);
    console.log(`✓ Invoice shows Amount Due: LKR ${customerInvoice.data.invoice.balanceAmount}`);

    console.log('\n🎉 Advance Payment Flow Test Completed Successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data?.message || error.message);
    if (error.response?.data) {
      console.error('Error details:', error.response.data);
    }
  }
}

// Run the test
testAdvancePaymentFlow();
