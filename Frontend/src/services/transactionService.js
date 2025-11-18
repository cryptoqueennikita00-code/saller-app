import api from './api.js';
import API_CONFIG from '../config/api.js';

export const transactionService = {
  // Get user balance
  async getBalance() {
    try {
      const response = await api.get('/api/payments/balance');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load balance' };
    }
  },

  // Get transactions
  async getTransactions(params = {}) {
    try {
      const response = await api.get('/api/transactions/my-transactions', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load transactions' };
    }
  },

  // Get transaction stats
  async getStats() {
    try {
      const response = await api.get('/api/transactions/stats');
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load transaction stats' };
    }
  },

  // Request withdrawal
  async requestWithdrawal(data) {
    try {
      const response = await api.post('/api/transactions/withdraw', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to request withdrawal' };
    }
  },

  // Get withdrawal requests (admin)
  async getWithdrawals(params = {}) {
    try {
      const response = await api.get('/api/transactions/withdrawals', { params });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load withdrawal requests' };
    }
  },

  // Process withdrawal (admin)
  async processWithdrawal(transactionId, data) {
    try {
      const response = await api.put(`/api/transactions/withdrawals/${transactionId}/process`, data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to process withdrawal' };
    }
  }
};