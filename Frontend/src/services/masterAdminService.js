import api from './api.js';

export const masterAdminService = {
  // ==================== DASHBOARD SERVICES ====================
  async getDashboardStats() {
    try {
      const response = await api.get('/api/master-admin/dashboard/stats');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load dashboard stats' };
    }
  },

  async getPlatformAnalytics() {
    try {
      const response = await api.get('/api/master-admin/dashboard/analytics');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load platform analytics' };
    }
  },

  async getDashboardOverview() {
    try {
      const response = await api.get('/api/master-admin/dashboard/overview');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load dashboard overview' };
    }
  },

  async getSystemHealth() {
    try {
      const response = await api.get('/api/master-admin/dashboard/health');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load system health' };
    }
  },

  // ==================== USER MANAGEMENT SERVICES ====================
  async getUsers(params = {}) {
    try {
      const response = await api.get('/api/master-admin/users', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load users' };
    }
  },

  async getUserDetails(userId) {
    try {
      const response = await api.get(`/api/master-admin/users/${userId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load user details' };
    }
  },

  async banUser(userId, data) {
    try {
      const response = await api.post(`/api/master-admin/users/${userId}/ban`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to ban user' };
    }
  },

  async unbanUser(userId) {
    try {
      const response = await api.post(`/api/master-admin/users/${userId}/unban`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to unban user' };
    }
  },

  async freezeUser(userId, data) {
    try {
      const response = await api.post(`/api/master-admin/users/${userId}/freeze`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to freeze user account' };
    }
  },

  async unfreezeUser(userId) {
    try {
      const response = await api.post(`/api/master-admin/users/${userId}/unfreeze`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to unfreeze user account' };
    }
  },

  // ==================== PRODUCT MANAGEMENT SERVICES ====================
  async getProducts(params = {}) {
    try {
      const response = await api.get('/api/master-admin/products', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load products' };
    }
  },

  // ==================== ORDER MANAGEMENT SERVICES ====================
  async getOrders(params = {}) {
    try {
      const response = await api.get('/api/master-admin/orders', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load orders' };
    }
  }
};