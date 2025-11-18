<template>
  <div class="cart-page">
    <div class="container">
      <h2>Shopping Cart</h2>
      
      <div v-if="cartItems.length === 0" class="empty-cart">
        <p>Your cart is empty</p>
        <router-link to="/products" class="btn btn-primary">Start Shopping</router-link>
      </div>
      
      <div v-else>
        <div class="cart-items">
          <div 
            v-for="item in cartItems" 
            :key="getItemKey(item)" 
            class="cart-item"
          >
            <div class="item-image">
              <img 
                v-if="item.product && item.product.images && item.product.images.length > 0" 
                :src="`http://localhost:5000/uploads/${item.product.images[0]}`" 
                :alt="item.product.name"
              >
              <div v-else class="no-image">No Image</div>
            </div>
            
            <div class="item-details">
              <h4>{{ item.product ? item.product.name : 'Unknown Product' }}</h4>
              <p class="item-price">${{ item.product ? item.product.price : 0 }}</p>
            </div>
            
            <div class="item-actions">
              <div class="quantity-controls">
                <button 
                  @click="updateQuantity(getProductId(item), item.quantity - 1)"
                  :disabled="item.quantity <= 1"
                  class="btn-quantity"
                >-</button>
                <span class="quantity">{{ item.quantity }}</span>
                <button 
                  @click="updateQuantity(getProductId(item), item.quantity + 1)"
                  class="btn-quantity"
                >+</button>
              </div>
              <button 
                @click="removeItem(getProductId(item))" 
                class="btn-remove"
              >Remove</button>
            </div>
            
            <div class="item-total">
              ${{ ((item.product ? item.product.price : 0) * item.quantity).toFixed(2) }}
            </div>
          </div>
        </div>
        
        <div class="cart-summary">
          <div class="summary-card">
            <h3>Order Summary</h3>
            <div class="summary-row">
              <span>Subtotal:</span>
              <span>${{ cartTotal.toFixed(2) }}</span>
            </div>
            <div class="summary-row">
              <span>Shipping:</span>
              <span>${{ shippingCost.toFixed(2) }}</span>
            </div>
            <div class="summary-row">
              <span>Tax:</span>
              <span>${{ commissionAmount.toFixed(2) }}</span>
            </div>
            <div class="summary-row total">
              <span>Total:</span>
              <span>${{ grandTotal.toFixed(2) }}</span>
            </div>
            <button @click="openCheckoutModal" class="btn btn-success btn-checkout">
              Proceed to Checkout
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Checkout Modal -->
    <div v-if="showCheckoutModal" class="modal-overlay" @click="closeCheckoutModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>Checkout</h3>
          <button class="btn-close" @click="closeCheckoutModal">×</button>
        </div>
        
        <div class="modal-body">
          <!-- Order Summary -->
          <div class="checkout-summary">
            <h4>Order Summary</h4>
            <div class="summary-items">
              <div 
                v-for="item in cartItems" 
                :key="getItemKey(item)" 
                class="summary-item"
              >
                <span class="item-name">{{ item.product ? item.product.name : 'Unknown Product' }} × {{ item.quantity }}</span>
                <span class="item-price">${{ ((item.product ? item.product.price : 0) * item.quantity).toFixed(2) }}</span>
              </div>
            </div>
            <div class="summary-total">
              <div class="total-row">
                <span>Total:</span>
                <span>${{ grandTotal.toFixed(2) }}</span>
              </div>
            </div>
          </div>

          <!-- Payment Methods -->
          <div class="payment-methods">
            <h4>Select Payment Method</h4>
            
            <div class="methods-list">
              <div 
                v-for="method in paymentMethods" 
                :key="method.id"
                class="method-item"
                :class="{ active: selectedMethod === method.id }"
                @click="selectPaymentMethod(method.id)"
              >
                <div class="method-icon">{{ method.icon }}</div>
                <div class="method-info">
                  <h5>{{ method.name }}</h5>
                  <p>{{ method.description }}</p>
                </div>
                <div class="method-radio">
                  <input 
                    type="radio" 
                    :id="method.id" 
                    :value="method.id" 
                    v-model="selectedMethod"
                  >
                </div>
              </div>
            </div>
          </div>

          <!-- Payment Form -->
          <div v-if="selectedMethod" class="payment-form">
            <div v-if="selectedMethod === 'free' && grandTotal === 0" class="free-payment">
              <p>You're purchasing free items. No payment required.</p>
              <button 
                @click="processFreePayment" 
                class="btn btn-success"
                :disabled="processingPayment"
              >
                <span v-if="processingPayment">Processing...</span>
                <span v-else>Complete Order</span>
              </button>
            </div>

            <div v-else-if="selectedMethod === 'free' && grandTotal > 0" class="alert alert-warning">
              Free payment method is only available for free items.
            </div>

            <div v-else class="gateway-payment">
              <p>You'll be redirected to {{ getMethodName(selectedMethod) }} to complete your payment.</p>
              <button 
                @click="processGatewayPayment" 
                class="btn btn-primary"
                :disabled="processingPayment"
              >
                <span v-if="processingPayment">Processing...</span>
                <span v-else>Pay with {{ getMethodName(selectedMethod) }}</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Loading State -->
        <div v-if="loading" class="modal-loading">
          <div class="spinner"></div>
          <p>Loading payment methods...</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'Cart',
  setup() {
    const cartItems = ref([]);
    const router = useRouter();
    const showCheckoutModal = ref(false);
    const paymentMethods = ref([]);
    const selectedMethod = ref('');
    const processingPayment = ref(false);
    const loading = ref(false);

    // Safe product ID access
    const getProductId = (item) => {
      return item.product?._id || item.productId || 'unknown';
    };

    const getItemKey = (item) => {
      return getProductId(item) + '-' + item.quantity;
    };

    const loadCart = () => {
      try {
        const savedCart = localStorage.getItem('cart');
        if (savedCart) {
          const parsedCart = JSON.parse(savedCart);
          cartItems.value = parsedCart.filter(item => 
            item && (item.product || item.productId) && item.quantity
          );
        }
      } catch (error) {
        console.error('Error loading cart:', error);
        cartItems.value = [];
      }
    };

    const saveCart = () => {
      localStorage.setItem('cart', JSON.stringify(cartItems.value));
    };

    const updateQuantity = (productId, newQuantity) => {
      if (newQuantity < 1) {
        removeItem(productId);
        return;
      }
      
      const item = cartItems.value.find(item => getProductId(item) === productId);
      if (item) {
        item.quantity = newQuantity;
        saveCart();
      }
    };

    const removeItem = (productId) => {
      cartItems.value = cartItems.value.filter(item => getProductId(item) !== productId);
      saveCart();
    };

    const cartSubtotal = computed(() => {
      return cartItems.value.reduce((total, item) => {
        const price = item.product ? item.product.price : 0;
        return total + (price * item.quantity);
      }, 0);
    });

    const shippingCost = computed(() => {
      return cartSubtotal.value > 0 ? 10 : 0;
    });

    const commissionAmount = computed(() => {
      return cartSubtotal.value * 0.1;
    });

    const grandTotal = computed(() => {
      return cartSubtotal.value + shippingCost.value + commissionAmount.value;
    });

    const checkAuth = () => {
      const token = localStorage.getItem('token');
      if (!token) {
        return false;
      }
      return true;
    };

    const openCheckoutModal = async () => {
      try {
        if (!checkAuth()) {
          alert('Please log in to continue with checkout');
          router.push('/login');
          return;
        }

        if (cartItems.value.length === 0) {
          alert('Your cart is empty');
          return;
        }

        loading.value = true;
        showCheckoutModal.value = true;

        const token = localStorage.getItem('token');

        try {
          const response = await axios.get('http://localhost:5000/api/payment-gateway/methods', {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });

          if (response.data && response.data.data && response.data.data.methods) {
            paymentMethods.value = response.data.data.methods;
            
            if (paymentMethods.value.length > 0) {
              selectedMethod.value = paymentMethods.value[0].id;
            }
          }
        } catch (apiError) {
          console.error('Payment methods API error:', apiError);
          paymentMethods.value = [
            {
              id: 'flutterwave',
              name: 'Flutterwave',
              description: 'Pay with Flutterwave',
              icon: '🌐'
            },
            {
              id: 'paystack',
              name: 'Paystack', 
              description: 'Pay with Paystack',
              icon: '💳'
            }
          ];
          selectedMethod.value = 'flutterwave';
        }

      } catch (error) {
        alert('Failed to load checkout: ' + (error.response?.data?.message || 'Please try again'));
        closeCheckoutModal();
      } finally {
        loading.value = false;
      }
    };

    const closeCheckoutModal = () => {
      showCheckoutModal.value = false;
      selectedMethod.value = '';
      processingPayment.value = false;
    };

    const selectPaymentMethod = (methodId) => {
      selectedMethod.value = methodId;
    };

    const getMethodName = (methodId) => {
      const method = paymentMethods.value.find(m => m.id === methodId);
      return method ? method.name : '';
    };

    // ✅ FIXED: SIMPLIFIED AND ROBUST ORDER CREATION
    const createOrder = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) {
          throw new Error('Please log in to continue');
        }

        console.log('🔄 Creating order...');

        // Prepare order items
        const orderItems = cartItems.value.map(item => {
          const productId = getProductId(item);
          const price = item.product ? item.product.price : 0;
          
          if (!productId || productId === 'unknown') {
            throw new Error('Invalid product in cart');
          }

          return {
            product: productId,
            quantity: item.quantity,
            price: price
          };
        });

        // Calculate totals
        const subtotal = orderItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const commission = subtotal * 0.1;
        const totalAmount = subtotal + commission;

        const orderData = {
          items: orderItems,
          totalAmount: totalAmount,
          shippingAddress: {
            address: "123 Main Street",
            city: "Lagos", 
            state: "Lagos",
            country: "Nigeria",
            zipCode: "100001"
          },
          paymentMethod: selectedMethod.value === 'free' ? 'free' : 'card'
        };

        console.log('📤 Sending order data:', orderData);

        // Create order
        const response = await axios.post('http://localhost:5000/api/orders/', orderData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        console.log('📨 Order response:', response.data);

        // ✅ FIXED: MULTIPLE WAYS TO GET ORDER ID
        let orderId = null;

        // Try different response formats
        if (response.data?.order?._id) {
          orderId = response.data.order._id;
        } else if (response.data?.data?.order?._id) {
          orderId = response.data.data.order._id;
        } else if (response.data?._id) {
          orderId = response.data._id;
        } else if (response.data?.id) {
          orderId = response.data.id;
        } else if (response.data?.orderId) {
          orderId = response.data.orderId;
        } else if (response.data?.orderID) {
          orderId = response.data.orderID;
        } else if (response.data?.data?._id) {
          orderId = response.data.data._id;
        }

        // ✅ FIXED: WORKAROUND - FETCH LATEST ORDER IF NO ID RETURNED
        if (!orderId) {
          console.log('🔄 No order ID in response, fetching latest order...');
          const ordersResponse = await axios.get('http://localhost:5000/api/orders/', {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });

          if (ordersResponse.data?.orders?.length > 0) {
            // Get the most recent order (assuming first is latest)
            const latestOrder = ordersResponse.data.orders[0];
            orderId = latestOrder._id || latestOrder.id;
            console.log('✅ Found latest order ID:', orderId);
          }
        }

        if (!orderId) {
          throw new Error('Order created but could not retrieve order ID');
        }

        console.log('✅ Order created successfully! ID:', orderId);
        return orderId;

      } catch (error) {
        console.error('❌ Order creation failed:', error);
        
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          router.push('/login');
          throw new Error('Your session has expired. Please log in again.');
        }
        
        throw new Error(error.response?.data?.message || 'Failed to create order. Please try again.');
      }
    };

    const processFreePayment = async () => {
      try {
        processingPayment.value = true;

        if (!checkAuth()) {
          router.push('/login');
          return;
        }

        console.log('🔄 Starting free payment process...');

        const orderId = await createOrder();
        console.log('✅ Order created with ID:', orderId);

        const token = localStorage.getItem('token');
        const paymentData = {
          amount: 0,
          orderId: orderId,
          items: cartItems.value.map(item => ({
            product: getProductId(item),
            quantity: item.quantity
          }))
        };

        await axios.post('http://localhost:5000/api/payment-gateway/test-payment', paymentData, {
          headers: { 
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        console.log('✅ Free payment processed successfully');

        // Clear cart and show success
        cartItems.value = [];
        localStorage.removeItem('cart');
        
        alert('🎉 Order placed successfully!');
        closeCheckoutModal();
        router.push('/orders');

      } catch (error) {
        console.error('❌ Free payment failed:', error);
        alert('Payment failed: ' + error.message);
      } finally {
        processingPayment.value = false;
      }
    };

    const processGatewayPayment = async () => {
      try {
        processingPayment.value = true;

        console.log('🔄 Starting gateway payment process...');

        if (!checkAuth()) {
          alert('Please log in to continue with payment');
          router.push('/login');
          return;
        }

        if (cartItems.value.length === 0) {
          alert('Your cart is empty');
          return;
        }

        // ✅ CREATE ORDER FIRST
        const orderId = await createOrder();
        console.log('✅ Order created with ID:', orderId);

        const user = JSON.parse(localStorage.getItem('user') || '{}');
        const token = localStorage.getItem('token');

        // Calculate payment amount
        const subtotal = cartItems.value.reduce((sum, item) => {
          const price = item.product ? item.product.price : 0;
          return sum + (price * item.quantity);
        }, 0);
        
        const commission = subtotal * 0.1;
        const paymentAmount = subtotal + commission;

        const paymentData = {
          amount: paymentAmount,
          currency: 'NGN',
          email: user.email || 'customer@example.com',
          phone: user.phone || '+2348000000000',
          orderId: orderId
        };

        console.log('💳 Payment data:', paymentData);

        let response;
        
        if (selectedMethod.value === 'flutterwave') {
          console.log('🔄 Initializing Flutterwave...');
          response = await axios.post('http://localhost:5000/api/payment-gateway/flutterwave/initialize', paymentData, {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          console.log('✅ Flutterwave response:', response.data);
          
          if (response.data.data && response.data.data.paymentLink) {
            console.log('🔗 Redirecting to Flutterwave...');
            window.location.href = response.data.data.paymentLink;
          } else {
            throw new Error('Invalid response from Flutterwave');
          }
          
        } else if (selectedMethod.value === 'paystack') {
          console.log('🔄 Initializing Paystack...');
          response = await axios.post('http://localhost:5000/api/payment-gateway/paystack/initialize', paymentData, {
            headers: { 
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          console.log('✅ Paystack response:', response.data);
          
          if (response.data.data && response.data.data.authorizationUrl) {
            console.log('🔗 Redirecting to Paystack...');
            window.location.href = response.data.data.authorizationUrl;
          } else {
            throw new Error('Invalid response from Paystack');
          }
        } else {
          throw new Error(`Unsupported payment method: ${selectedMethod.value}`);
        }

      } catch (error) {
        console.error('❌ Gateway payment failed:', error);
        
        let errorMessage = 'Payment failed: ';
        
        if (error.response?.status === 401 || error.response?.status === 403) {
          errorMessage += 'Your session has expired. Please log in again.';
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          router.push('/login');
        } else if (error.response?.data?.message) {
          errorMessage += error.response.data.message;
        } else if (error.message) {
          errorMessage += error.message;
        } else {
          errorMessage += 'Please try again';
        }
        
        alert(errorMessage);
      } finally {
        processingPayment.value = false;
      }
    };

    onMounted(loadCart);

    return {
      cartItems,
      cartTotal: cartSubtotal,
      shippingCost,
      commissionAmount,
      grandTotal,
      showCheckoutModal,
      paymentMethods,
      selectedMethod,
      processingPayment,
      loading,
      updateQuantity,
      removeItem,
      openCheckoutModal,
      closeCheckoutModal,
      selectPaymentMethod,
      getMethodName,
      processFreePayment,
      processGatewayPayment,
      getProductId,
      getItemKey
    };
  }
}
</script>

<style scoped>
.cart-page {
  padding: 2rem 0;
}

.empty-cart {
  text-align: center;
  padding: 3rem;
  color: #7f8c8d;
}

.cart-items {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 2rem;
}

.cart-item {
  display: grid;
  grid-template-columns: 100px 1fr auto auto;
  gap: 1rem;
  align-items: center;
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.item-image {
  width: 100px;
  height: 100px;
  background: #f8f9fa;
  border-radius: 5px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.item-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-image {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.item-details h4 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
}

.item-price {
  color: #27ae60;
  font-weight: bold;
  margin: 0;
}

.item-actions {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: center;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.btn-quantity {
  width: 30px;
  height: 30px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 5px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-quantity:disabled {
  background: #f8f9fa;
  cursor: not-allowed;
}

.quantity {
  padding: 0 0.5rem;
  font-weight: bold;
}

.btn-remove {
  background: #e74c3c;
  color: white;
  border: none;
  padding: 0.25rem 0.75rem;
  border-radius: 5px;
  cursor: pointer;
  font-size: 0.8rem;
}

.item-total {
  font-weight: bold;
  color: #2c3e50;
  font-size: 1.1rem;
}

.cart-summary {
  display: flex;
  justify-content: flex-end;
}

.summary-card {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  width: 300px;
}

.summary-card h3 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
  text-align: center;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid #f0f0f0;
}

.summary-row.total {
  border-bottom: none;
  border-top: 2px solid #f0f0f0;
  padding-top: 0.5rem;
  font-weight: bold;
  font-size: 1.1rem;
}

.btn-checkout {
  width: 100%;
  margin-top: 1rem;
  padding: 1rem;
  font-size: 1.1rem;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  background: white;
  border-radius: 10px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #f0f0f0;
}

.modal-header h3 {
  margin: 0;
  color: #2c3e50;
}

.btn-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #7f8c8d;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-close:hover {
  color: #e74c3c;
}

.modal-body {
  padding: 1.5rem;
}

.checkout-summary {
  margin-bottom: 2rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #f0f0f0;
}

.checkout-summary h4 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.summary-items {
  margin-bottom: 1rem;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
}

.item-name {
  color: #555;
}

.item-price {
  font-weight: 500;
}

.summary-total {
  border-top: 1px solid #f0f0f0;
  padding-top: 0.5rem;
}

.total-row {
  display: flex;
  justify-content: space-between;
  font-weight: bold;
  font-size: 1.1rem;
  color: #2c3e50;
}

.payment-methods {
  margin-bottom: 2rem;
}

.payment-methods h4 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.methods-list {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.method-item {
  display: flex;
  align-items: center;
  padding: 1rem;
  border: 2px solid #f0f0f0;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.method-item:hover {
  border-color: #3498db;
}

.method-item.active {
  border-color: #3498db;
  background: #f8fafc;
}

.method-icon {
  font-size: 1.5rem;
  margin-right: 1rem;
}

.method-info {
  flex: 1;
}

.method-info h5 {
  margin: 0 0 0.25rem 0;
  color: #2c3e50;
}

.method-info p {
  margin: 0;
  font-size: 0.8rem;
  color: #7f8c8d;
}

.method-radio input {
  margin: 0;
}

.payment-form {
  padding-top: 1rem;
  border-top: 1px solid #f0f0f0;
}

.free-payment, .gateway-payment {
  text-align: center;
}

.free-payment p, .gateway-payment p {
  margin-bottom: 1rem;
  color: #555;
}

.alert {
  padding: 0.75rem;
  border-radius: 5px;
  margin-bottom: 1rem;
}

.alert-warning {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  color: #856404;
}

.modal-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

@media (max-width: 768px) {
  .cart-item {
    grid-template-columns: 80px 1fr;
    gap: 1rem;
  }
  
  .item-actions {
    grid-column: 1 / -1;
    flex-direction: row;
    justify-content: space-between;
  }
  
  .item-total {
    grid-column: 2;
    text-align: right;
  }
  
  .cart-summary {
    justify-content: center;
  }
  
  .summary-card {
    width: 100%;
  }

  .modal-content {
    margin: 1rem;
    max-height: calc(100vh - 2rem);
  }

  .method-item {
    padding: 0.75rem;
  }

  .method-icon {
    font-size: 1.25rem;
    margin-right: 0.75rem;
  }
}
</style>