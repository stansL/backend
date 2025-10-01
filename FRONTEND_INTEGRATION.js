// Frontend API Service Integration Guide
// This file should be placed in frontend/src/services/api.js

import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.VUE_APP_API_URL || 'http://localhost:3000/api/v1',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      window.location = '/login';
    }
    return Promise.reject(error);
  }
);

// Authentication API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
  logout: () => api.post('/auth/logout')
};

// Dashboard API
export const dashboardAPI = {
  getOverview: () => api.get('/dashboard'),
  getStats: () => api.get('/dashboard/stats'),
  getCharts: (params) => api.get('/dashboard/charts', { params }),
  getUserDashboard: () => api.get('/dashboard/user'),
  refreshDashboard: () => api.post('/dashboard/refresh')
};

// Users API
export const usersAPI = {
  getUsers: (params) => api.get('/users', { params }),
  getUserById: (id) => api.get(`/users/${id}`),
  updateUser: (id, data) => api.put(`/users/${id}`, data),
  deleteUser: (id) => api.delete(`/users/${id}`)
};

// Todos API
export const todosAPI = {
  getTodos: (params) => api.get('/users/todos/my', { params }),
  createTodo: (data) => api.post('/users/todos', data),
  updateTodo: (id, data) => api.put(`/users/todos/${id}`, data),
  deleteTodo: (id) => api.delete(`/users/todos/${id}`),
  toggleTodo: (id) => api.patch(`/users/todos/${id}/toggle`)
};

// Stats API  
export const statsAPI = {
  getAppStats: () => api.get('/stats'),
  getUserActivity: (params) => api.get('/stats/activity', { params }),
  getPerformanceMetrics: () => api.get('/stats/performance')
};

export default api;