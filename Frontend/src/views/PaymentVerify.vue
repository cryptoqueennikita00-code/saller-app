<template>
  <div class="payment-verify-page">
    <div class="container">
      <div class="verification-container">
        <!-- Loading State -->
        <div v-if="loading" class="verification-loading">
          <div class="spinner"></div>
          <h2>Verifying Payment...</h2>
          <p>Please wait while we confirm your payment</p>
        </div>

        <!-- Success State -->
        <div v-else-if="verificationResult.status === 'success'" class="verification-success">
          <div class="success-icon">✓</div>
          <h2>Payment Successful!</h2>
          <p>Your payment has been verified and processed successfully.</p>
          
          <div class="payment-details">
            <h3>Payment Details</h3>
            <div class="details-grid">
              <div class="detail-item">
                <span class="label">Amount:</span>
                <span class="value">{{ formatAmount(verificationResult.data.transaction.amount, verificationResult.data.transaction.currency) }}</span>
              </div>
              <div class="detail-item">
                <span class="label">Reference:</span>
                <span class="value">{{ verificationResult.data.transaction.reference }}</span>
              </div>
              <div class="detail-item">
                <span class="label">Payment Method:</span>
                <span class="value">{{ verificationResult.data.transaction.paymentMethod }}</span>
              </div>
              <div class="detail-item">
                <span class="label">Status:</span>
                <span class="value status-completed">{{ verificationResult.data.transaction.status }}</span>
              </div>
              <div class="detail-item">
                <span class="label">Date:</span>
                <span class="value">{{ formatDate(verificationResult.data.transaction.createdAt) }}</span>
              </div>
            </div>
          </div>

          <div class="action-buttons">
            <router-link to="/orders" class="btn btn-primary">View Orders</router-link>
            <router-link to="/products" class="btn btn-outline">Continue Shopping</router-link>
          </div>
        </div>

        <!-- Failed State -->
        <div v-else-if="verificationResult.status === 'error'" class="verification-failed">
          <div class="failed-icon">✕</div>
          <h2>Payment Verification Failed</h2>
          <p class="error-message">{{ verificationResult.message }}</p>
          
          <div v-if="verificationResult.data" class="payment-details">
            <h3>Transaction Details</h3>
            <div class="details-grid">
              <div class="detail-item">
                <span class="label">Reference:</span>
                <span class="value">{{ verificationResult.data.transaction?.reference }}</span>
              </div>
              <div class="detail-item">
                <span class="label">Status:</span>
                <span class="value status-failed">{{ verificationResult.data.transaction?.status || 'failed' }}</span>
              </div>
            </div>
          </div>

          <div class="action-buttons">
            <button @click="retryVerification" class="btn btn-primary" :disabled="retrying">
              <span v-if="retrying">Retrying...</span>
              <span v-else>Retry Verification</span>
            </button>
            <router-link to="/cart" class="btn btn-outline">Back to Cart</router-link>
            <router-link to="/" class="btn btn-secondary">Go Home</router-link>
          </div>
        </div>

        <!-- Error State -->
        <div v-else-if="error" class="verification-error">
          <div class="error-icon">⚠</div>
          <h2>Verification Error</h2>
          <p class="error-message">{{ error }}</p>
          
          <div class="action-buttons">
            <button @click="retryVerification" class="btn btn-primary" :disabled="retrying">
              <span v-if="retrying">Retrying...</span>
              <span v-else>Retry Verification</span>
            </button>
            <router-link to="/cart" class="btn btn-outline">Back to Cart</router-link>
          </div>
        </div>

        Debug Info (for development)
        <div v-if="isDevelopment && verificationResult" class="debug-info">
          <h3>Debug Information</h3>
          <details>
            <summary>Full Response Data</summary>
            <pre>{{ JSON.stringify(verificationResult, null, 2) }}</pre>
          </details>
          <details>
            <summary>Query Parameters</summary>
            <pre>{{ JSON.stringify($route.query, null, 2) }}</pre>
          </details>
        </div> 
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'PaymentVerify',
  setup() {
    const route = useRoute();
    const router = useRouter();
    const loading = ref(true);
    const error = ref('');
    const verificationResult = ref(null);
    const retrying = ref(false);
    const isDevelopment = ref(process.env.NODE_ENV === 'development');

    const verifyPayment = async () => {
      try {
        loading.value = true;
        error.value = '';
        
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('Please log in to verify payment');
        }

        const { gateway, transaction_id, reference } = route.query;

        if (!gateway) {
          throw new Error('Payment gateway not specified');
        }

        let verifyUrl = '';
        const params = {};

        // Determine which verification endpoint to call based on gateway
        if (gateway === 'paystack') {
          if (!reference) {
            throw new Error('Payment reference is required for Paystack verification');
          }
          verifyUrl = 'http://localhost:5000/api/payment-gateway/paystack/verify';
          params.reference = reference;
        } else if (gateway === 'flutterwave') {
          if (!transaction_id) {
            throw new Error('Transaction ID is required for Flutterwave verification');
          }
          verifyUrl = 'http://localhost:5000/api/payment-gateway/flutterwave/verify';
          params.transaction_id = transaction_id;
        } else {
          throw new Error(`Unsupported payment gateway: ${gateway}`);
        }

        console.log(`Verifying ${gateway} payment with:`, params);

        const response = await axios.get(verifyUrl, {
          headers: {
            Authorization: `Bearer ${token}`
          },
          params: params
        });

        verificationResult.value = response.data;
        
        // If payment is successful, clear cart
        if (response.data.status === 'success' && 
            response.data.data.transaction?.status === 'completed') {
          localStorage.removeItem('cart');
        }

      } catch (err) {
        console.error('Payment verification error:', err);
        error.value = err.response?.data?.message || err.message || 'Failed to verify payment';
        verificationResult.value = err.response?.data || {
          status: 'error',
          message: error.value
        };
      } finally {
        loading.value = false;
      }
    };

    const retryVerification = async () => {
      retrying.value = true;
      await verifyPayment();
      retrying.value = false;
    };

    const formatAmount = (amount, currency) => {
      if (!amount) return 'N/A';
      const formatter = new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: currency || 'NGN'
      });
      return formatter.format(amount);
    };

    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleString();
    };

    onMounted(() => {
      verifyPayment();
    });

    return {
      loading,
      error,
      verificationResult,
      retrying,
      isDevelopment,
      retryVerification,
      formatAmount,
      formatDate
    };
  }
}
</script>

<style scoped>
.payment-verify-page {
  min-height: 80vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 0;
}

.verification-container {
  width: 100%;
  max-width: 600px;
  background: white;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  padding: 3rem;
  text-align: center;
}

/* Loading State */
.verification-loading {
  padding: 2rem;
}

.spinner {
  width: 60px;
  height: 60px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 2rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.verification-loading h2 {
  color: #2c3e50;
  margin-bottom: 1rem;
}

.verification-loading p {
  color: #7f8c8d;
  font-size: 1.1rem;
}

/* Success State */
.verification-success {
  color: #27ae60;
}

.success-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.verification-success h2 {
  color: #27ae60;
  margin-bottom: 1rem;
}

.verification-success p {
  color: #7f8c8d;
  font-size: 1.1rem;
  margin-bottom: 2rem;
}

/* Failed State */
.verification-failed {
  color: #e74c3c;
}

.failed-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.verification-failed h2 {
  color: #e74c3c;
  margin-bottom: 1rem;
}

.error-message {
  color: #e74c3c;
  font-size: 1.1rem;
  margin-bottom: 2rem;
  background: #fdf2f2;
  padding: 1rem;
  border-radius: 8px;
  border-left: 4px solid #e74c3c;
}

/* Error State */
.verification-error {
  color: #f39c12;
}

.error-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.verification-error h2 {
  color: #f39c12;
  margin-bottom: 1rem;
}

/* Payment Details */
.payment-details {
  background: #f8f9fa;
  border-radius: 10px;
  padding: 1.5rem;
  margin: 2rem 0;
  text-align: left;
}

.payment-details h3 {
  color: #2c3e50;
  margin-bottom: 1rem;
  text-align: center;
}

.details-grid {
  display: grid;
  gap: 0.75rem;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.5rem 0;
  border-bottom: 1px solid #e9ecef;
}

.detail-item:last-child {
  border-bottom: none;
}

.label {
  font-weight: 600;
  color: #555;
}

.value {
  color: #2c3e50;
  font-weight: 500;
}

.status-completed {
  color: #27ae60;
  font-weight: bold;
}

.status-failed {
  color: #e74c3c;
  font-weight: bold;
}

/* Action Buttons */
.action-buttons {
  display: flex;
  gap: 1rem;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 2rem;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  text-decoration: none;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-block;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
}

.btn-outline {
  background: transparent;
  color: #3498db;
  border: 2px solid #3498db;
}

.btn-outline:hover {
  background: #3498db;
  color: white;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background: #7f8c8d;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Debug Info */
.debug-info {
  margin-top: 3rem;
  padding-top: 2rem;
  border-top: 1px solid #e9ecef;
  text-align: left;
}

.debug-info h3 {
  color: #7f8c8d;
  margin-bottom: 1rem;
  font-size: 1rem;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.debug-info details {
  margin-bottom: 1rem;
  background: #f8f9fa;
  border-radius: 5px;
  padding: 0.5rem;
}

.debug-info summary {
  cursor: pointer;
  font-weight: 600;
  color: #555;
  padding: 0.5rem;
}

.debug-info pre {
  background: #2c3e50;
  color: #ecf0f1;
  padding: 1rem;
  border-radius: 5px;
  overflow-x: auto;
  font-size: 0.8rem;
  margin-top: 0.5rem;
}

/* Responsive Design */
@media (max-width: 768px) {
  .verification-container {
    margin: 1rem;
    padding: 2rem 1.5rem;
  }

  .action-buttons {
    flex-direction: column;
    align-items: center;
  }

  .btn {
    width: 100%;
    max-width: 250px;
  }

  .detail-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }

  .success-icon,
  .failed-icon,
  .error-icon {
    font-size: 3rem;
  }
}

@media (max-width: 480px) {
  .verification-container {
    padding: 1.5rem 1rem;
  }

  .payment-details {
    padding: 1rem;
  }

  .debug-info pre {
    font-size: 0.7rem;
    padding: 0.75rem;
  }
}
</style>