import axios from 'axios';
import API_CONFIG from '../config/api.js';

const api = axios.create({
  baseURL: API_CONFIG.BASE_URL,
  timeout: 10000,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { status, data } = error.response || {};
    
    console.log('🔐 API Error Interceptor:', { 
      status, 
      code: data?.code, 
      message: data?.message,
      url: error.config?.url 
    });
    
    if (status === 401) {
      // Unauthorized - clear storage and redirect to login
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    } 
    else if (status === 403) {
      // Handle different types of 403 errors from your backend middleware
      switch (data?.code) {
        case 'ACCOUNT_BANNED':
          console.log('🚫 Account banned detected via API');
          // Update local storage to reflect banned status
          const user = JSON.parse(localStorage.getItem('user') || '{}');
          const updatedBannedUser = {
            ...user,
            isBanned: true,
            banReason: data.banReason,
            isActive: false
          };
          localStorage.setItem('user', JSON.stringify(updatedBannedUser));
          
          // Redirect to banned page if not already there
          if (!window.location.pathname.includes('/banned-account')) {
            window.location.href = '/banned-account';
          }
          break;
          
        case 'ACCOUNT_FROZEN':
          console.log('❄️ Account frozen detected via API');
          // Update local storage to reflect frozen status
          const userData = JSON.parse(localStorage.getItem('user') || '{}');
          const updatedFrozenUser = {
            ...userData,
            isFrozen: true,
            freezeReason: data.freezeReason
          };
          localStorage.setItem('user', JSON.stringify(updatedFrozenUser));
          
          // Redirect to frozen page if not already there
          if (!window.location.pathname.includes('/frozen-account')) {
            window.location.href = '/frozen-account';
          }
          break;
          
        case 'ACCOUNT_INACTIVE':
          console.log('💤 Account inactive detected via API');
          // Update local storage to reflect inactive status
          const userInfo = JSON.parse(localStorage.getItem('user') || '{}');
          const updatedInactiveUser = {
            ...userInfo,
            isActive: false
          };
          localStorage.setItem('user', JSON.stringify(updatedInactiveUser));
          
          // Redirect to inactive page if not already there
          if (!window.location.pathname.includes('/inactive-account')) {
            window.location.href = '/inactive-account';
          }
          break;
          
        case 'ADMIN_ACCESS_REQUIRED':
        case 'VENDOR_ACCESS_REQUIRED':
        case 'ROLE_ACCESS_DENIED':
          console.warn('🔒 Role-based access denied:', data?.message);
          // Redirect to appropriate dashboard based on user role
          this.redirectToRoleBasedDashboard();
          break;
          
        default:
          console.warn('🚫 Access forbidden:', data?.message);
          // Show user-friendly message for other 403 errors
          if (data?.message && !error.config._skipErrorHandler) {
            this.showErrorNotification(data.message);
          }
      }
    } 
    else if (status >= 500) {
      console.error('🚨 Server error:', data?.error);
      this.showErrorNotification('Server error. Please try again later.');
    }
    
    return Promise.reject(error);
  }
);

// Helper methods
const redirectToRoleBasedDashboard = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const userRole = user.role || 'customer';
  
  if (['admin', 'super_admin', 'master_admin'].includes(userRole)) {
    window.location.href = '/admin/dashboard';
  } else if (userRole === 'vendor') {
    window.location.href = '/vendor/dashboard';
  } else {
    window.location.href = '/customer/dashboard';
  }
};

const showErrorNotification = (message) => {
  // You can integrate with your notification system here
  // For now, we'll use console and alert as fallback
  console.error('Error Notification:', message);
  
  // Only show alert if not on account status pages
  const currentPath = window.location.pathname;
  const isAccountStatusPage = [
    '/banned-account',
    '/frozen-account', 
    '/inactive-account'
  ].some(path => currentPath.includes(path));
  
  if (!isAccountStatusPage && !message.includes('Account')) {
    alert(message);
  }
};

// Export the helper methods for use elsewhere
export const apiHelpers = {
  redirectToRoleBasedDashboard,
  showErrorNotification
};

// API service methods with automatic account status handling
export const authAPI = {
  login: (credentials) => api.post('/api/auth/login', credentials),
  register: (userData) => api.post('/api/auth/register', userData),
  logout: () => api.post('/api/auth/logout'),
  verify: () => api.get('/api/auth/verify'),
  getProfile: () => api.get('/api/auth/me'),
  updateProfile: (userData) => api.put('/api/auth/profile', userData),
};

export const adminAPI = {
  // Users
  getMyUsers: () => api.get('/api/admin/my-users'),
  getUsers: () => api.get('/api/admin/users'),
  getUser: (id) => api.get(`/api/admin/users/${id}`),
  updateUser: (id, userData) => api.put(`/api/admin/users/${id}`, userData),
  banUser: (id, reason) => api.post(`/api/admin/users/${id}/ban`, { reason }),
  freezeUser: (id, reason) => api.post(`/api/admin/users/${id}/freeze`, { reason }),
  unfreezeUser: (id) => api.post(`/api/admin/users/${id}/unfreeze`),
  activateUser: (id) => api.post(`/api/admin/users/${id}/activate`),
  
  // Dashboard stats
  getDashboardStats: () => api.get('/api/admin/dashboard/stats'),
  getRecentActivities: () => api.get('/api/admin/activities'),
  
  // Products
  getProducts: () => api.get('/api/admin/products'),
  createProduct: (productData) => api.post('/api/admin/products', productData),
  updateProduct: (id, productData) => api.put(`/api/admin/products/${id}`, productData),
  deleteProduct: (id) => api.delete(`/api/admin/products/${id}`),
  
  // Orders
  getOrders: () => api.get('/api/admin/orders'),
  updateOrderStatus: (id, status) => api.put(`/api/admin/orders/${id}/status`, { status }),
};

export const vendorAPI = {
  // Products
  getProducts: () => api.get('/api/vendor/products'),
  createProduct: (productData) => api.post('/api/vendor/products', productData),
  updateProduct: (id, productData) => api.put(`/api/vendor/products/${id}`, productData),
  deleteProduct: (id) => api.delete(`/api/vendor/products/${id}`),
  
  // Orders
  getOrders: () => api.get('/api/vendor/orders'),
  updateOrderStatus: (id, status) => api.put(`/api/vendor/orders/${id}/status`, { status }),
  
  // Dashboard
  getVendorStats: () => api.get('/api/vendor/dashboard/stats'),
};

export const customerAPI = {
  // Products
  getProducts: (params = {}) => api.get('/api/products', { params }),
  getProduct: (id) => api.get(`/api/products/${id}`),
  
  // Orders
  getOrders: () => api.get('/api/customer/orders'),
  createOrder: (orderData) => api.post('/api/customer/orders', orderData),
  cancelOrder: (id) => api.post(`/api/customer/orders/${id}/cancel`),
  
  // Cart
  getCart: () => api.get('/api/customer/cart'),
  addToCart: (productData) => api.post('/api/customer/cart/items', productData),
  updateCartItem: (id, quantity) => api.put(`/api/customer/cart/items/${id}`, { quantity }),
  removeFromCart: (id) => api.delete(`/api/customer/cart/items/${id}`),
  clearCart: () => api.delete('/api/customer/cart'),
};

export const publicAPI = {
  getProducts: (params = {}) => api.get('/api/public/products', { params }),
  getProduct: (id) => api.get(`/api/public/products/${id}`),
  getCategories: () => api.get('/api/public/categories'),
};

// Special method to check account status without triggering redirects
export const checkAccountStatus = async () => {
  try {
    const token = localStorage.getItem('token') || localStorage.getItem('authToken');
    if (!token) {
      return { status: 'no-token', user: null };
    }
    
    const response = await api.get('/api/auth/verify', {
      _skipErrorHandler: true // Prevent interceptor from handling errors
    });
    
    const userData = response.data;
    // Update localStorage with fresh user data
    localStorage.setItem('user', JSON.stringify(userData));
    
    // Determine account status
    if (userData.isBanned) {
      return { status: 'banned', user: userData };
    }
    if (userData.isFrozen) {
      return { status: 'frozen', user: userData };
    }
    if (!userData.isActive) {
      return { status: 'inactive', user: userData };
    }
    
    return { status: 'active', user: userData };
    
  } catch (error) {
    console.error('Error checking account status:', error);
    
    // If we get a 403 with specific codes, update local storage
    if (error.response?.status === 403) {
      const data = error.response.data;
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      
      switch (data.code) {
        case 'ACCOUNT_BANNED':
          localStorage.setItem('user', JSON.stringify({ ...user, isBanned: true }));
          return { status: 'banned', user: { ...user, isBanned: true } };
        case 'ACCOUNT_FROZEN':
          localStorage.setItem('user', JSON.stringify({ ...user, isFrozen: true }));
          return { status: 'frozen', user: { ...user, isFrozen: true } };
        case 'ACCOUNT_INACTIVE':
          localStorage.setItem('user', JSON.stringify({ ...user, isActive: false }));
          return { status: 'inactive', user: { ...user, isActive: false } };
      }
    }
    
    return { status: 'error', user: null, error: error.message };
  }
};

export default api;