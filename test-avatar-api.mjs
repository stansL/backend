import fetch from 'node-fetch';

// Test the /api/v1/auth/me endpoint to see what avatar is returned

async function testAvatarAPI() {
  try {
    // You need to provide your actual auth token from localStorage
    const token = process.argv[2];
    
    if (!token) {
      console.log('\n❌ Please provide your auth token as an argument');
      console.log('Usage: node test-avatar-api.mjs YOUR_AUTH_TOKEN_HERE\n');
      console.log('To get your token:');
      console.log('1. Open your browser');
      console.log('2. Press F12 to open DevTools');
      console.log('3. Go to Console tab');
      console.log('4. Type: localStorage.getItem("auth_token")');
      console.log('5. Copy the token and run: node test-avatar-api.mjs "YOUR_TOKEN"\n');
      process.exit(1);
    }

    console.log('\n🔍 Testing Avatar API...\n');
    console.log('Token (first 20 chars):', token.substring(0, 20) + '...');

    const response = await fetch('http://localhost:3000/api/v1/auth/me', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();

    console.log('\n📊 API Response:');
    console.log('Status:', response.status);
    console.log('Success:', data.success);
    
    if (data.data && data.data.user) {
      const user = data.data.user;
      console.log('\n👤 User Data:');
      console.log('Name:', user.firstName, user.lastName);
      console.log('Email:', user.email);
      console.log('Avatar:', user.avatar);
      console.log('\n✅ Avatar value in API response:', user.avatar || '(null/empty)');
    } else if (data.data) {
      console.log('\n👤 User Data (direct):');
      console.log('Name:', data.data.firstName, data.data.lastName);
      console.log('Email:', data.data.email);
      console.log('Avatar:', data.data.avatar);
      console.log('\n✅ Avatar value in API response:', data.data.avatar || '(null/empty)');
    } else {
      console.log('\n❌ Unexpected response format:');
      console.log(JSON.stringify(data, null, 2));
    }

  } catch (error) {
    console.error('\n❌ Error testing API:', error.message);
  }
}

testAvatarAPI();
