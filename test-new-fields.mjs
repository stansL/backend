import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api/v1';

// Test data
const testUser = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe.test@example.com',
  password: 'TestPass123!',
  nationalId: '12345678',
  phoneNumber: '+254712345678',
  department: 'IT Department'
};

const updateData = {
  nationalId: '87654321',
  phoneNumber: '+254787654321',
  department: 'HR Department'
};

async function testNewUserFields() {
  try {
    console.log('🚀 Testing new user fields...\n');

    // 1. Register a new user with the new fields
    console.log('1. Registering user with new fields...');
    const registerResponse = await axios.post(`${API_BASE_URL}/auth/register`, testUser);
    
    if (registerResponse.data.success) {
      console.log('✅ User registered successfully');
      console.log('User data:', JSON.stringify(registerResponse.data.data.user, null, 2));
    }

    const token = registerResponse.data.data.token;
    const userId = registerResponse.data.data.user.id;

    // 2. Test profile update with new fields
    console.log('\n2. Updating profile with new fields...');
    const profileUpdateResponse = await axios.put(
      `${API_BASE_URL}/auth/profile`,
      updateData,
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    if (profileUpdateResponse.data.success) {
      console.log('✅ Profile updated successfully');
      console.log('Updated user data:', JSON.stringify(profileUpdateResponse.data.data, null, 2));
    }

    // 3. Test user search with new fields
    console.log('\n3. Testing user search with new fields...');
    // First, need to get admin token (assuming there's an admin user)
    const adminLoginResponse = await axios.post(`${API_BASE_URL}/auth/login`, {
      email: 'admin@decasoft.com',
      password: 'Admin123!@#'
    });

    if (adminLoginResponse.data.success) {
      const adminToken = adminLoginResponse.data.data.token;
      
      // Search by department
      const searchResponse = await axios.get(
        `${API_BASE_URL}/users?search=HR`,
        {
          headers: {
            Authorization: `Bearer ${adminToken}`
          }
        }
      );

      if (searchResponse.data.success) {
        console.log('✅ Search by department successful');
        console.log('Search results:', JSON.stringify(searchResponse.data.data, null, 2));
      }
    }

    // 4. Test user update (admin operation)
    if (adminLoginResponse.data.success) {
      console.log('\n4. Testing admin user update with new fields...');
      const adminToken = adminLoginResponse.data.data.token;
      
      const adminUpdateResponse = await axios.put(
        `${API_BASE_URL}/users/${userId}`,
        {
          department: 'Finance Department',
          nationalId: '99999999'
        },
        {
          headers: {
            Authorization: `Bearer ${adminToken}`
          }
        }
      );

      if (adminUpdateResponse.data.success) {
        console.log('✅ Admin user update successful');
        console.log('Updated user data:', JSON.stringify(adminUpdateResponse.data.data, null, 2));
      }
    }

    console.log('\n🎉 All tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.response?.status === 400) {
      console.log('Validation errors:', error.response.data.errors);
    }
  }
}

// Test validation errors
async function testValidationErrors() {
  console.log('\n🧪 Testing validation errors...\n');

  try {
    // Test invalid phone number format
    console.log('1. Testing invalid phone number format...');
    await axios.post(`${API_BASE_URL}/auth/register`, {
      ...testUser,
      email: 'invalid.phone@example.com',
      phoneNumber: '0712345678' // Invalid format, should be +254...
    });
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ Phone number validation working correctly');
      console.log('Errors:', error.response.data.errors);
    }
  }

  try {
    // Test invalid national ID (too short)
    console.log('\n2. Testing invalid national ID...');
    await axios.post(`${API_BASE_URL}/auth/register`, {
      ...testUser,
      email: 'invalid.id@example.com',
      nationalId: '123' // Too short
    });
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ National ID validation working correctly');
      console.log('Errors:', error.response.data.errors);
    }
  }

  try {
    // Test invalid national ID (non-numeric)
    console.log('\n3. Testing non-numeric national ID...');
    await axios.post(`${API_BASE_URL}/auth/register`, {
      ...testUser,
      email: 'invalid.id2@example.com',
      nationalId: 'ABC12345' // Non-numeric
    });
  } catch (error) {
    if (error.response?.status === 400) {
      console.log('✅ National ID numeric validation working correctly');
      console.log('Errors:', error.response.data.errors);
    }
  }
}

// Run the tests
async function runTests() {
  await testNewUserFields();
  await testValidationErrors();
}

runTests().catch(console.error);