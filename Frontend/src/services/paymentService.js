import api from './api.js';
import API_CONFIG from '../config/api.js';

export const paymentService = {
  // Flutterwave payment
  async initializeFlutterwave(data) {
    try {
      const response = await api.post('/api/payments/flutterwave/initialize', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to initialize Flutterwave payment' };
    }
  },

  async verifyFlutterwave(transactionId) {
    try {
      const response = await api.get(`/api/payments/flutterwave/verify?transaction_id=${transactionId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to verify Flutterwave payment' };
    }
  },

  // Paystack payment
  async initializePaystack(data) {
    try {
      const response = await api.post('/api/payments/paystack/initialize', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to initialize Paystack payment' };
    }
  },

  // Test payment for free products
  async processTestPayment(data) {
    try {
      const response = await api.post('/api/payments/test-payment', data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to process test payment' };
    }
  }
};