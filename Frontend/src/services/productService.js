import api from './api.js';
import API_CONFIG from '../config/api.js';

export const productService = {
  // Get all products
  async getProducts(filters = {}) {
    try {
      const response = await api.get(API_CONFIG.ENDPOINTS.PRODUCTS.LIST, {
        params: filters
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load products' };
    }
  },

  // Create new product
  async createProduct(productData) {
    try {
      const response = await api.post(
        API_CONFIG.ENDPOINTS.PRODUCTS.CREATE, 
        productData, 
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to create product' };
    }
  },

  // Update product
  async updateProduct(productId, productData) {
    try {
      const response = await api.put(
        API_CONFIG.ENDPOINTS.PRODUCTS.UPDATE.replace(':id', productId),
        productData,
        {
          headers: productData instanceof FormData 
            ? { 'Content-Type': 'multipart/form-data' }
            : { 'Content-Type': 'application/json' }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to update product' };
    }
  },

  // Delete product
  async deleteProduct(productId) {
    try {
      const response = await api.delete(
        API_CONFIG.ENDPOINTS.PRODUCTS.DELETE.replace(':id', productId)
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to delete product' };
    }
  },

  // Get products by vendor
  async getProductsByVendor(vendorId) {
    try {
      const response = await api.get(
        API_CONFIG.ENDPOINTS.PRODUCTS.BY_VENDOR.replace(':vendorId', vendorId)
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load vendor products' };
    }
  },

  // Get products by category
  async getProductsByCategory(category) {
    try {
      const response = await api.get(
        API_CONFIG.ENDPOINTS.PRODUCTS.BY_CATEGORY.replace(':category', category)
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: 'Failed to load category products' };
    }
  }
};