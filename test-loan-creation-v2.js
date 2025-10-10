/**
 * Quick Test Script for Loan Creation v2
 * 
 * This script tests the new loan creation endpoint
 * 
 * Usage: node test-loan-creation-v2.js
 */

import fetch from 'node-fetch';

const API_URL = 'http://localhost:3000/api/v1';

// Test configuration
const TEST_USER_ID = 1; // Change this to a valid user ID in your database
const TEST_AMOUNT = 5000;
const AUTH_TOKEN = 'YOUR_AUTH_TOKEN_HERE'; // You'll need to get this from login

async function testLoanCreation() {
  console.log('🧪 Testing Loan Creation v2 Implementation\n');
  console.log('=' .repeat(60));
  
  try {
    console.log('\n📝 Test 1: Create a new loan');
    console.log('-'.repeat(60));
    
    const response = await fetch(`${API_URL}/kitty/loans`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`,
      },
      body: JSON.stringify({
        user_id: TEST_USER_ID,
        principal_amount: TEST_AMOUNT,
        notes: 'Test loan from v2 implementation',
      }),
    });

    const data = await response.json();
    
    console.log(`Status: ${response.status} ${response.statusText}`);
    console.log('Response:', JSON.stringify(data, null, 2));
    
    if (response.ok) {
      console.log('\n✅ SUCCESS! Loan created successfully');
      console.log(`Loan ID: ${data.data.loan_id}`);
      console.log(`Principal: ${data.data.principal_amount}`);
      console.log(`Interest: ${data.data.interest_amount}`);
      console.log(`Total Due: ${data.data.total_amount_due}`);
      console.log(`Available Funds Remaining: ${data.metadata.available_funds_remaining}`);
    } else {
      console.log('\n❌ FAILED! Loan creation failed');
      if (data.error) {
        console.log(`Error Code: ${data.error.code}`);
        console.log(`Error Message: ${data.error.message}`);
        if (data.error.details) {
          console.log('Error Details:', JSON.stringify(data.error.details, null, 2));
        }
      }
    }
    
  } catch (error) {
    console.error('\n💥 ERROR:', error.message);
    console.error(error);
  }
  
  console.log('\n' + '='.repeat(60));
}

async function testValidation() {
  console.log('\n📝 Test 2: Test validation (invalid amount)');
  console.log('-'.repeat(60));
  
  try {
    const response = await fetch(`${API_URL}/kitty/loans`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${AUTH_TOKEN}`,
      },
      body: JSON.stringify({
        user_id: TEST_USER_ID,
        principal_amount: -100, // Invalid amount
      }),
    });

    const data = await response.json();
    
    console.log(`Status: ${response.status} ${response.statusText}`);
    console.log('Response:', JSON.stringify(data, null, 2));
    
    if (!response.ok && data.errors) {
      console.log('\n✅ Validation working correctly!');
    } else {
      console.log('\n⚠️ Expected validation error but got success');
    }
    
  } catch (error) {
    console.error('\n💥 ERROR:', error.message);
  }
}

async function testConcurrency() {
  console.log('\n📝 Test 3: Test concurrent requests (same user)');
  console.log('-'.repeat(60));
  console.log('Sending 3 concurrent loan requests for same user...\n');
  
  try {
    const promises = Array(3).fill(null).map((_, index) => 
      fetch(`${API_URL}/kitty/loans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${AUTH_TOKEN}`,
        },
        body: JSON.stringify({
          user_id: TEST_USER_ID,
          principal_amount: 1000,
          notes: `Concurrent test request ${index + 1}`,
        }),
      }).then(r => r.json())
    );

    const results = await Promise.all(promises);
    
    const successes = results.filter(r => r.success).length;
    const failures = results.filter(r => !r.success).length;
    
    console.log(`✅ Successful: ${successes}`);
    console.log(`❌ Failed: ${failures}`);
    
    results.forEach((result, index) => {
      console.log(`\nRequest ${index + 1}:`);
      if (result.success) {
        console.log(`  ✅ Created loan: ${result.data.loan_id}`);
      } else {
        console.log(`  ❌ ${result.error?.code}: ${result.error?.message}`);
      }
    });
    
    if (successes === 1 && failures === 2) {
      console.log('\n✅ Concurrency control working! Only 1 loan created.');
    } else if (successes > 1) {
      console.log('\n⚠️ WARNING: Multiple loans created for same user!');
    }
    
  } catch (error) {
    console.error('\n💥 ERROR:', error.message);
  }
}

// Main execution
async function runTests() {
  console.log('\n🚀 Loan Creation v2 - Test Suite');
  console.log(`📅 ${new Date().toISOString()}\n`);
  
  if (AUTH_TOKEN === 'YOUR_AUTH_TOKEN_HERE') {
    console.log('⚠️  Please set AUTH_TOKEN in the script before running tests');
    console.log('   You can get a token by logging in first.\n');
    return;
  }
  
  await testLoanCreation();
  await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
  
  await testValidation();
  await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
  
  await testConcurrency();
  
  console.log('\n✨ All tests completed!\n');
}

runTests();
