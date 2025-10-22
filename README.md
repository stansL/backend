# DecaSoft Backend API

A comprehensive Node.js Express REST API backend with MySQL integration, JWT authentication, and real-time features for the DecaSoft Vue.js dashboard application.

## 🚀 Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **RESTful API**: Complete CRUD operations for all resources
- **Real-time Updates**: Socket.IO integration for live dashboard updates
- **Database**: MySQL with Sequelize ORM, migrations, and seeders
- **Security**: Helmet, CORS, rate limiting, input validation
- **Logging**: Winston logger with file and console outputs
- **Error Handling**: Centralized error handling middleware
- **Documentation**: API documentation and examples

## 📋 Requirements

- Node.js >= 18.0.0
- MySQL >= 8.0
- npm >= 8.0.0

## 🛠️ Installation

1. **Clone and navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` file with your database credentials and configuration.

4. **Database setup**
   ```bash
   # Create database
   npm run db:create
   
   # Run migrations
   npm run migrate
   
   # Seed database with sample data
   npm run seed
   ```

## 🏃‍♂️ Running the Application

### Development
```bash
npm run dev
```

### Production
```bash
npm start
```

The server will run on `http://localhost:3000` by default.

## 📊 API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/me` - Get current user
- `PUT /api/v1/auth/profile` - Update profile
- `PUT /api/v1/auth/password` - Change password
- `POST /api/v1/auth/logout` - Logout

### Dashboard
- `GET /api/v1/dashboard` - Get dashboard overview
- `GET /api/v1/dashboard/stats` - Get dashboard statistics
- `GET /api/v1/dashboard/charts` - Get chart data
- `GET /api/v1/dashboard/user` - Get user-specific dashboard
- `POST /api/v1/dashboard/refresh` - Refresh dashboard data

### Users (Admin only)
- `GET /api/v1/users` - Get all users
- `GET /api/v1/users/:id` - Get user by ID
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user

### Todos
- `GET /api/v1/users/todos/my` - Get user's todos
- `POST /api/v1/users/todos` - Create todo
- `PUT /api/v1/users/todos/:id` - Update todo
- `DELETE /api/v1/users/todos/:id` - Delete todo
- `PATCH /api/v1/users/todos/:id/toggle` - Toggle todo completion

### Statistics (Admin only)
- `GET /api/v1/stats` - Get application statistics
- `GET /api/v1/stats/activity` - Get user activity
- `GET /api/v1/stats/performance` - Get performance metrics

## 🔐 Authentication

The API uses JWT (JSON Web Tokens) for authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Default Users
After seeding, you can login with:

**Admin User:**
- Email: `admin@decasoft.com`
- Password: `admin123`

**Regular User:**
- Email: `john@decasoft.com`
- Password: `password123`

## 🗄️ Database Schema

### Users
- User authentication and profile information
- Roles: admin, user, manager

### DashboardStats
- Key-value statistics for dashboard display
- Tracks changes and performance metrics

### SupportTickets
- Customer support ticket system
- Status tracking and assignment

### TodoTasks
- User task management
- Priority and completion tracking

### TimelineEvents
- System and user activity timeline
- Public/private event tracking

### ChartData
- Chart configuration and data storage
- Multiple chart type support

## 🔧 Configuration

Key environment variables:

```env
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=decasoft_app
DB_USER=root
DB_PASS=your_password

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRE=7d

# Frontend
FRONTEND_URL=http://members.decagonpride.com
```

## 📁 Project Structure

```
src/
├── config/          # Database and app configuration
├── controllers/     # Route handlers and business logic
├── middleware/      # Custom middleware (auth, validation, errors)
├── models/          # Sequelize models and associations
├── routes/          # API route definitions
├── migrations/      # Database migration files
├── seeders/         # Database seed files
└── server.js        # Main application entry point
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

## 📝 Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with nodemon
- `npm run migrate` - Run database migrations
- `npm run migrate:undo` - Undo last migration
- `npm run seed` - Run database seeders
- `npm run seed:undo` - Undo database seeders
- `npm run db:create` - Create database
- `npm run db:drop` - Drop database
- `npm run lint` - Run ESLint
- `npm run lint:fix` - Fix ESLint issues

## 🔄 Real-time Features

The API includes Socket.IO for real-time updates:
- Dashboard statistics updates
- Chart data changes
- User activity notifications

## 🛡️ Security Features

- JWT authentication with secure secret
- Password hashing with bcrypt
- Request rate limiting
- CORS configuration
- Input validation and sanitization
- SQL injection prevention with Sequelize
- Security headers with Helmet

## 📈 Monitoring

- Winston logging to files and console
- Request/response logging with Morgan
- Error tracking and reporting
- Performance metrics endpoint

## 🤝 Integration with Frontend

This backend is designed to work seamlessly with the Vue.js frontend:
1. CORS configured for frontend URL (http://members.decagonpride.com)
2. API endpoints match frontend service requirements
3. Real-time updates via Socket.IO
4. JWT token-based authentication
5. Data structure matches frontend models

## 🚀 Deployment

1. Set production environment variables
2. Run database migrations
3. Build and start the application:
   ```bash
   NODE_ENV=production npm start
   ```

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions, please contact the development team or create an issue in the project repository.