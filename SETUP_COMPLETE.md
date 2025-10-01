# 🚀 Complete Backend Setup & Frontend Integration Guide

## ✅ Backend Setup Complete!

Your Node.js Express REST API backend is now fully configured and ready for integration with the Vue.js frontend.

### 🏗️ What's Been Created

#### **Core Structure**
- ✅ Express server with JWT authentication
- ✅ MySQL database with Sequelize ORM
- ✅ Complete API endpoints for dashboard data
- ✅ Real-time updates with Socket.IO
- ✅ Security middleware (CORS, Helmet, Rate Limiting)
- ✅ Comprehensive error handling and logging

#### **Database Schema**
- ✅ Users (authentication & profiles)
- ✅ DashboardStats (key metrics)
- ✅ SupportTickets (customer support)
- ✅ TodoTasks (task management)
- ✅ TimelineEvents (activity feed)
- ✅ ChartData (dashboard charts)

#### **API Endpoints**
- ✅ Authentication (`/api/v1/auth/*`)
- ✅ Dashboard data (`/api/v1/dashboard/*`)
- ✅ User management (`/api/v1/users/*`)
- ✅ Statistics (`/api/v1/stats/*`)

## 🔧 Next Steps: Database Setup

### 1. **MySQL Database Setup**
```bash
# Option 1: Create database manually in MySQL
CREATE DATABASE decasoft_app;

# Option 2: Use Sequelize CLI (recommended)
cd backend
npm run db:create
```

### 2. **Run Migrations**
```bash
npm run migrate
```

### 3. **Seed Sample Data**
```bash
npm run seed
```

### 4. **Start Development Server**
```bash
npm run dev
```

## 🔐 Test Authentication

After seeding, test with these credentials:

**Admin User:**
- Email: `admin@decasoft.com`
- Password: `admin123`

**Regular User:**
- Email: `john@decasoft.com`
- Password: `password123`

## 🔌 Frontend Integration

### 1. **Create API Service in Frontend**

Create `frontend/src/services/api.js`:

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:3000/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add auth token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
```

### 2. **Update Frontend Environment**

Add to `frontend/.env`:
```env
VUE_APP_API_URL=http://localhost:3000/api/v1
VUE_APP_SOCKET_URL=http://localhost:3000
```

### 3. **Install Axios in Frontend**
```bash
cd frontend
npm install axios socket.io-client
```

### 4. **Update Pinia Stores**

Replace mock data in frontend stores with API calls:

```javascript
// Example: frontend/src/stores/dashboard.js
import { dashboardAPI } from '@/services/api';

export const useDashboardStore = defineStore('dashboard', () => {
  const stats = ref([]);
  const loading = ref(false);

  const fetchDashboardData = async () => {
    loading.value = true;
    try {
      const response = await dashboardAPI.getOverview();
      stats.value = response.data.data.stats;
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      loading.value = false;
    }
  };

  return { stats, loading, fetchDashboardData };
});
```

## 🔄 Real-time Updates

### Backend Socket.IO Setup ✅
Already configured and running on the same port as the API.

### Frontend Socket.IO Integration

Add to your Vue components:
```javascript
import { io } from 'socket.io-client';

export default {
  mounted() {
    this.socket = io('http://localhost:3000');
    
    this.socket.on('stat-updated', (data) => {
      // Update dashboard stats in real-time
      this.updateStat(data.stat);
    });
    
    this.socket.on('dashboard-refreshed', (data) => {
      // Refresh dashboard data
      this.refreshData(data);
    });
  },
  
  beforeUnmount() {
    this.socket?.disconnect();
  }
};
```

## 🧪 API Testing

Test your API endpoints:

```bash
# Health check
curl http://localhost:3000/health

# Login
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@decasoft.com","password":"admin123"}'

# Get dashboard data (with token)
curl -X GET http://localhost:3000/api/v1/dashboard \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

## 📊 Dashboard Data Migration

The backend now contains all the dashboard data from your frontend:

### ✅ Migrated Data:
- **Statistics**: Revenue, customers, orders, capital gains
- **Charts**: Line charts, pie charts, doughnut charts, bar charts
- **Support Tickets**: Sample tickets with status tracking
- **Todo Tasks**: Sample tasks with priorities and completion
- **Timeline Events**: System events and user activities
- **User Profiles**: Admin and user accounts

## 🚀 Development Workflow

### **Backend** (Port 3000)
```bash
cd backend
npm run dev  # Starts with nodemon
```

### **Frontend** (Port 8087)  
```bash
cd frontend
npm run dev  # Your existing Vite setup
```

### **Database Operations**
```bash
# Create migration
npx sequelize-cli migration:generate --name add-new-feature

# Create seeder
npx sequelize-cli seed:generate --name add-sample-data

# Reset database
npm run migrate:undo:all && npm run migrate && npm run seed
```

## 🛡️ Security & Production

### Environment Variables
Update `.env` for production:
```env
NODE_ENV=production
JWT_SECRET=your-super-secure-secret-key
DB_PASS=your-secure-database-password
FRONTEND_URL=https://your-frontend-domain.com
```

### Production Deployment
```bash
# Build and start
NODE_ENV=production npm start

# With PM2 (recommended)
npm install -g pm2
pm2 start src/server.js --name "decasoft-backend"
```

## 📝 Summary

🎉 **You now have a complete full-stack application!**

- ✅ **Backend**: Node.js + Express + MySQL + JWT Auth
- ✅ **Frontend**: Vue 3 + Vite + Pinia + Bootstrap
- ✅ **Real-time**: Socket.IO integration
- ✅ **Database**: Complete schema with sample data
- ✅ **Security**: Authentication, authorization, validation
- ✅ **Development**: Hot reload, error handling, logging

### 🔗 Integration Points:
1. Replace frontend mock data with API calls
2. Add authentication flow to frontend
3. Implement real-time updates
4. Test all CRUD operations
5. Deploy both applications

**Happy coding! 🚀**