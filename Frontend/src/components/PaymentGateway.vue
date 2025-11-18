<template>
  <div class="payment-gateway">
    <div class="payment-header">
      <h2>Complete Your Payment</h2>
      <p>Choose your preferred payment method</p>
    </div>

    <div class="payment-options">
      <!-- Flutterwave Option -->
      <div class="payment-option" :class="{ 'selected': selectedMethod === 'flutterwave' }">
        <div class="option-header" @click="selectMethod('flutterwave')">
          <div class="option-icon">
            <img src="/flutterwave-logo.png" alt="Flutterwave" v-if="false">
            <span class="icon-flutterwave" v-else></span>
          </div>
          <div class="option-info">
            <h3>Flutterwave</h3>
            <p>Pay with card, bank transfer, or mobile money</p>
          </div>
          <div class="option-radio">
            <input 
              type="radio" 
              name="paymentMethod" 
              value="flutterwave" 
              v-model="selectedMethod"
            >
          </div>
        </div>
        
        <div v-if="selectedMethod === 'flutterwave'" class="option-details">
          <div class="payment-form">
            <div class="form-group">
              <label>Email Address</label>
              <input 
                type="email" 
                v-model="paymentDetails.email" 
                placeholder="Enter your email"
                required
              >
            </div>
            <div class="form-group">
              <label>Phone Number</label>
              <input 
                type="tel" 
                v-model="paymentDetails.phone" 
                placeholder="Enter your phone number"
                required
              >
            </div>
          </div>
        </div>
      </div>

      <!-- Paystack Option -->
      <div class="payment-option" :class="{ 'selected': selectedMethod === 'paystack' }">
        <div class="option-header" @click="selectMethod('paystack')">
          <div class="option-icon">
            <img src="/paystack-logo.png" alt="Paystack" v-if="false">
            <span class="icon-paystack" v-else></span>
          </div>
          <div class="option-info">
            <h3>Paystack</h3>
            <p>Secure payments with card or bank transfer</p>
          </div>
          <div class="option-radio">
            <input 
              type="radio" 
              name="paymentMethod" 
              value="paystack" 
              v-model="selectedMethod"
            >
          </div>
        </div>
        
        <div v-if="selectedMethod === 'paystack'" class="option-details">
          <div class="payment-form">
            <div class="form-group">
              <label>Email Address</label>
              <input 
                type="email" 
                v-model="paymentDetails.email" 
                placeholder="Enter your email"
                required
              >
            </div>
          </div>
        </div>
      </div>

      <!-- Test Payment (Free Products) -->
      <div 
        class="payment-option" 
        :class="{ 'selected': selectedMethod === 'test' }"
        v-if="isFreeOrder"
      >
        <div class="option-header" @click="selectMethod('test')">
          <div class="option-icon">
            <span class="icon-free">🎁</span>
          </div>
          <div class="option-info">
            <h3>Free Purchase</h3>
            <p>This order contains free products</p>
          </div>
          <div class="option-radio">
            <input 
              type="radio" 
              name="paymentMethod" 
              value="test" 
              v-model="selectedMethod"
            >
          </div>
        </div>
        
        <div v-if="selectedMethod === 'test'" class="option-details">
          <div class="free-notice">
            <i class="icon-info"></i>
            <p>You're purchasing free products. No payment required!</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Order Summary -->
    <div class="order-summary">
      <h3>Order Summary</h3>
      <div class="summary-row">
        <span>Subtotal:</span>
        <span>₦{{ orderTotal.toLocaleString() }}</span>
      </div>
      <div class="summary-row">
        <span>Shipping:</span>
        <span>₦{{ shippingCost.toLocaleString() }}</span>
      </div>
      <div class="summary-row">
        <span>Tax:</span>
        <span>₦{{ taxAmount.toLocaleString() }}</span>
      </div>
      <div class="summary-row total">
        <span>Total:</span>
        <span>₦{{ grandTotal.toLocaleString() }}</span>
      </div>
      
      <div v-if="isFreeOrder" class="free-discount">
        <div class="summary-row">
          <span>Free Products Discount:</span>
          <span>-₦{{ freeDiscount.toLocaleString() }}</span>
        </div>
        <div class="summary-row final-total">
          <span>Amount to Pay:</span>
          <span>₦{{ finalAmount.toLocaleString() }}</span>
        </div>
      </div>
    </div>

    <!-- Payment Actions -->
    <div class="payment-actions">
      <button @click="$emit('cancel')" class="btn btn-secondary">
        Cancel
      </button>
      <button 
        @click="processPayment" 
        class="btn btn-primary"
        :disabled="processingPayment || !selectedMethod"
      >
        <span v-if="processingPayment">Processing...</span>
        <span v-else>
          {{ isFreeOrder && selectedMethod === 'test' ? 'Complete Free Order' : 'Pay Now' }}
        </span>
      </button>
    </div>

    <!-- Security Notice -->
    <div class="security-notice">
      <i class="icon-shield"></i>
      <span>Your payment is secure and encrypted</span>
    </div>
  </div>
</template>

<script>
import { ref, computed } from 'vue';
import { paymentService } from '../services/paymentService';

export default {
  name: 'PaymentGateway',
  props: {
    orderData: {
      type: Object,
      required: true
    },
    cartItems: {
      type: Array,
      required: true
    }
  },
  setup(props, { emit }) {
    const selectedMethod = ref('');
    const processingPayment = ref(false);
    const paymentDetails = ref({
      email: '',
      phone: ''
    });

    const user = ref(JSON.parse(localStorage.getItem('user') || '{}'));

    // Calculate order totals
    const orderTotal = computed(() => {
      return props.cartItems.reduce((total, item) => {
        const price = item.product.isFree && item.product.isPublic ? 0 : item.product.price;
        return total + (price * item.quantity);
      }, 0);
    });

    const shippingCost = computed(() => orderTotal.value > 50000 ? 0 : 1500);
    const taxAmount = computed(() => orderTotal.value * 0.075); // 7.5% VAT
    const grandTotal = computed(() => orderTotal.value + shippingCost.value + taxAmount.value);

    // Free order calculations
    const isFreeOrder = computed(() => {
      return props.cartItems.every(item => item.product.isFree && item.product.isPublic);
    });

    const freeDiscount = computed(() => {
      if (!isFreeOrder.value) return 0;
      return props.cartItems.reduce((total, item) => {
        return total + (item.product.originalPrice || item.product.price) * item.quantity;
      }, 0);
    });

    const finalAmount = computed(() => {
      return isFreeOrder.value ? 0 : grandTotal.value;
    });

    const selectMethod = (method) => {
      selectedMethod.value = method;
      // Pre-fill user details
      if (!paymentDetails.value.email && user.value.email) {
        paymentDetails.value.email = user.value.email;
      }
      if (!paymentDetails.value.phone && user.value.phone) {
        paymentDetails.value.phone = user.value.phone;
      }
    };

    const processPayment = async () => {
      try {
        processingPayment.value = true;

        if (isFreeOrder.value && selectedMethod.value === 'test') {
          // Process free order
          await paymentService.processTestPayment({
            amount: 0,
            orderId: props.orderData.orderId
          });
          
          emit('payment-success', {
            method: 'free',
            amount: 0,
            transactionId: 'FREE_' + Date.now()
          });
          return;
        }

        let paymentResult;

        if (selectedMethod.value === 'flutterwave') {
          paymentResult = await paymentService.initializeFlutterwave({
            amount: finalAmount.value,
            email: paymentDetails.value.email,
            phone: paymentDetails.value.phone,
            currency: 'NGN'
          });
          
          // Redirect to Flutterwave payment page
          if (paymentResult.data.paymentLink) {
            window.location.href = paymentResult.data.paymentLink;
          }
        } else if (selectedMethod.value === 'paystack') {
          paymentResult = await paymentService.initializePaystack({
            amount: finalAmount.value,
            email: paymentDetails.value.email,
            currency: 'NGN'
          });
          
          // Redirect to Paystack payment page
          if (paymentResult.data.authorizationUrl) {
            window.location.href = paymentResult.data.authorizationUrl;
          }
        }

      } catch (error) {
        console.error('Payment processing error:', error);
        alert('Payment failed: ' + (error.response?.data?.message || 'Please try again'));
      } finally {
        processingPayment.value = false;
      }
    };

    return {
      selectedMethod,
      processingPayment,
      paymentDetails,
      orderTotal,
      shippingCost,
      taxAmount,
      grandTotal,
      isFreeOrder,
      freeDiscount,
      finalAmount,
      selectMethod,
      processPayment
    };
  }
}
</script>

<style scoped>
.payment-gateway {
  max-width: 600px;
  margin: 0 auto;
  padding: 30px;
  background: white;
  border-radius: 12px;
  box-shadow: 0 5px 25px rgba(0,0,0,0.1);
}

.payment-header {
  text-align: center;
  margin-bottom: 30px;
}

.payment-header h2 {
  color: #2c3e50;
  margin-bottom: 8px;
}

.payment-header p {
  color: #7f8c8d;
  font-size: 1.1rem;
}

.payment-options {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 30px;
}

.payment-option {
  border: 2px solid #e0e0e0;
  border-radius: 10px;
  overflow: hidden;
  transition: all 0.3s ease;
}

.payment-option.selected {
  border-color: #3498db;
  box-shadow: 0 4px 15px rgba(52, 152, 219, 0.2);
}

.option-header {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  cursor: pointer;
  background: #f8f9fa;
  transition: background 0.3s ease;
}

.payment-option.selected .option-header {
  background: #e3f2fd;
}

.option-icon {
  width: 50px;
  height: 50px;
  background: white;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.option-info {
  flex: 1;
}

.option-info h3 {
  margin: 0 0 5px 0;
  color: #2c3e50;
  font-size: 1.1rem;
}

.option-info p {
  margin: 0;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.option-radio input[type="radio"] {
  width: 20px;
  height: 20px;
  accent-color: #3498db;
}

.option-details {
  padding: 20px;
  background: white;
  border-top: 1px solid #e0e0e0;
}

.payment-form {
  max-width: 300px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  color: #2c3e50;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  font-size: 14px;
  transition: border-color 0.3s ease;
}

.form-group input:focus {
  outline: none;
  border-color: #3498db;
}

.free-notice {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 15px;
  background: #d4edda;
  border: 1px solid #c3e6cb;
  border-radius: 6px;
  color: #155724;
}

.free-notice i {
  font-size: 1.2rem;
}

.order-summary {
  background: #f8f9fa;
  padding: 25px;
  border-radius: 10px;
  margin-bottom: 25px;
}

.order-summary h3 {
  margin: 0 0 15px 0;
  color: #2c3e50;
  text-align: center;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e9ecef;
}

.summary-row.total {
  border-bottom: none;
  border-top: 2px solid #e9ecef;
  padding-top: 8px;
  font-weight: bold;
  font-size: 1.1rem;
  color: #2c3e50;
}

.free-discount {
  margin-top: 15px;
  padding-top: 15px;
  border-top: 2px dashed #e9ecef;
}

.summary-row.final-total {
  font-weight: bold;
  font-size: 1.2rem;
  color: #27ae60;
  border-bottom: none;
}

.payment-actions {
  display: flex;
  gap: 15px;
  justify-content: flex-end;
  margin-bottom: 20px;
}

.security-notice {
  text-align: center;
  color: #7f8c8d;
  font-size: 0.9rem;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

/* Icons */
.icon-flutterwave::before { content: "🌐"; }
.icon-paystack::before { content: "💳"; }
.icon-free::before { content: "🎁"; }
.icon-info::before { content: "ℹ️"; }
.icon-shield::before { content: "🛡️"; }

/* Responsive Design */
@media (max-width: 768px) {
  .payment-gateway {
    padding: 20px;
    margin: 10px;
  }
  
  .option-header {
    padding: 15px;
  }
  
  .payment-actions {
    flex-direction: column;
  }
  
  .payment-actions .btn {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .option-header {
    flex-direction: column;
    text-align: center;
    gap: 10px;
  }
  
  .option-info {
    text-align: center;
  }
}
</style>