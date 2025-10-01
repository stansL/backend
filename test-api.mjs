const BASE_URL = 'http://localhost:3001';

async function testEndpoints() {
  console.log('🧪 Testing Backend API Endpoints\n');

  // Test health endpoint
  try {
    const healthResponse = await fetch(`${BASE_URL}/health`);
    const healthData = await healthResponse.json();
    console.log('✅ Health Check:', healthData);
  } catch (error) {
    console.log('❌ Health Check failed:', error.message);
  }

  // Test dashboard stats endpoint
  try {
    const statsResponse = await fetch(`${BASE_URL}/api/v1/stats`);
    if (statsResponse.ok) {
      const statsData = await statsResponse.json();
      console.log('✅ Dashboard Stats:', `${statsData.data?.length || 0} records`);
    } else {
      console.log('❌ Dashboard Stats:', statsResponse.status, statsResponse.statusText);
    }
  } catch (error) {
    console.log('❌ Dashboard Stats failed:', error.message);
  }

  // Test users endpoint (should require auth)
  try {
    const usersResponse = await fetch(`${BASE_URL}/api/v1/users`);
    console.log('📋 Users endpoint:', usersResponse.status, usersResponse.statusText);
  } catch (error) {
    console.log('❌ Users endpoint failed:', error.message);
  }

  console.log('\n🎯 Backend API testing complete!');
}

// Give the server a moment to start up
setTimeout(testEndpoints, 1000);