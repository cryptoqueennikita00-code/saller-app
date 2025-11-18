import api from './api.js';
import API_CONFIG from '../config/api.js';

export const adminService = {
  // Get dashboard stats
  async getDashboardStats() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.ADMIN.DASHBOARD);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load dashboard' };
    }
  },

  // Create new staff (admin/vendor)
  async createStaff(staffData) {
    try {
      const response = await api.post(API_CONFIG.ENDPOINTS.ADMIN.CREATE_STAFF, staffData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create staff' };
    }
  },

  // Get all staff members
  async getStaffList() {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.ADMIN.STAFF_LIST);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load staff list' };
    }
  }
};