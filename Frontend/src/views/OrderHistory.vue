<template>
  <div class="order-history">
    <div class="container">
      <h2>Order History</h2>
      
      <!-- Debug Info -->
      <div v-if="debugInfo.show" class="debug-info alert alert-warning">
        <h4>Debug Information:</h4>
        <p><strong>User:</strong> {{ debugInfo.user }}</p>
        <p><strong>Token:</strong> {{ debugInfo.hasToken ? 'Yes' : 'No' }}</p>
        <p><strong>API Response:</strong> {{ debugInfo.apiResponse }}</p>
        <p><strong>Orders Count:</strong> {{ orders.length }}</p>
        <button @click="debugInfo.show = false" class="btn btn-sm">Hide Debug</button>
      </div>

      <!-- Notifications Section -->
      <div v-if="unreadNotifications > 0" class="notifications-alert">
        <div class="alert alert-info">
          <i class="icon-bell"></i>
          You have {{ unreadNotifications }} unread notifications
          <button @click="loadNotifications" class="btn btn-sm btn-outline">
            View Notifications
          </button>
        </div>
      </div>

      <!-- Error Message -->
      <div v-if="errorMessage" class="alert alert-danger">
        {{ errorMessage }}
        <button @click="retryLoad" class="btn btn-sm btn-outline">Retry</button>
      </div>
      
      <div v-if="loading" class="loading">
        <p>Loading orders...</p>
      </div>
      
      <div v-else-if="orders.length === 0" class="no-orders">
        <p>No orders found</p>
        <p class="help-text">If you just placed an order, it might take a moment to appear.</p>
        <button @click="loadOrders" class="btn btn-secondary">Refresh</button>
        <router-link to="/products" class="btn btn-primary">Start Shopping</router-link>
        <button @click="showDebugInfo" class="btn btn-sm btn-outline">Debug Info</button>
      </div>
      
      <div v-else class="orders-list">
        <div 
          v-for="order in orders" 
          :key="order._id" 
          class="order-card"
          :class="{
            'requires-action': order.requiresAdminConfirmation && order.status === 'pending_confirmation',
            'pending-payment': order.paymentStatus === 'failed'
          }"
        >
          <div class="order-header">
            <h3>Order #{{ getOrderId(order) }}</h3>
            <div class="order-meta">
              <span class="order-status" :class="order.status">
                {{ formatStatus(order.status) }}
              </span>
              <span class="order-date">{{ formatDate(order.createdAt) }}</span>
            </div>
          </div>
          
          <!-- Order Alert Messages -->
          <div v-if="order.requiresAdminConfirmation && order.status === 'pending_confirmation'" 
               class="order-alert alert alert-warning">
            <i class="icon-clock"></i>
            <span>Waiting for admin confirmation</span>
          </div>
          
          <div v-if="order.paymentStatus === 'failed'" class="order-alert alert alert-danger">
            <i class="icon-alert"></i>
            <span>Payment failed. </span>
            <button @click="retryPayment(order._id)" class="btn btn-sm btn-outline">
              Retry Payment
            </button>
          </div>
          
          <div v-if="order.status === 'shipped' && order.trackingNumber" 
               class="order-alert alert alert-info">
            <i class="icon-truck"></i>
            <span>Shipped with tracking: {{ order.trackingNumber }}</span>
          </div>
          
          <div class="order-items">
            <div 
              v-for="item in safeItems(order.items)" 
              :key="getItemKey(item)" 
              class="order-item"
            >
              <div class="item-info">
                <span class="item-name">{{ getProductName(item) }}</span>
                <span class="item-vendor" v-if="showVendorInfo && getVendorName(item)">
                  by {{ getVendorName(item) }}
                </span>
              </div>
              <span class="item-quantity">x{{ safeQuantity(item) }}</span>
              <span class="item-price">₦{{ safeItemPrice(item) }}</span>
            </div>
          </div>
          
          <div class="order-footer">
            <div class="order-total">
              <strong>Total: ₦{{ safeTotalAmount(order) }}</strong>
              <small class="payment-method">({{ formatPaymentMethod(order.paymentMethod) }})</small>
            </div>
            
            <!-- Action Buttons for Admin/Vendor -->
            <div v-if="userRole !== 'customer'" class="order-actions">
              <button 
                v-if="order.status === 'pending_confirmation'" 
                @click="confirmOrder(order._id)"
                class="btn btn-success btn-sm"
              >
                Confirm Order
              </button>
              
              <button 
                v-if="order.status === 'confirmed'" 
                @click="showShippingModalFn(order)"
                class="btn btn-primary btn-sm"
              >
                Mark as Shipped
              </button>
              
              <button 
                v-if="order.status === 'shipped'" 
                @click="markAsDelivered(order._id)"
                class="btn btn-success btn-sm"
              >
                Mark as Delivered
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Shipping Modal -->
    <div v-if="showShippingModal" class="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <h3>Mark Order as Shipped</h3>
          <button @click="showShippingModal = null" class="btn-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label>Tracking Number (Optional)</label>
            <input 
              type="text" 
              v-model="shippingData.trackingNumber" 
              placeholder="Enter tracking number"
              class="form-control"
            >
          </div>
        </div>
        <div class="modal-footer">
          <button @click="showShippingModal = null" class="btn btn-secondary">Cancel</button>
          <button @click="updateOrderStatus('shipped')" class="btn btn-primary">
            Mark as Shipped
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'OrderHistory',
  setup() {
    const orders = ref([]);
    const showShippingModal = ref(null);
    const shippingData = ref({ trackingNumber: '' });
    const unreadNotifications = ref(0);
    const loading = ref(true);
    const errorMessage = ref('');
    const debugInfo = ref({
      show: false,
      user: '',
      hasToken: false,
      apiResponse: ''
    });

    const router = useRouter();
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const userRole = computed(() => user.role || 'customer');
    const showVendorInfo = computed(() => userRole.value !== 'customer');

    // Safe data access methods
    const safeItems = (items) => {
      return Array.isArray(items) ? items : [];
    };

    const getItemKey = (item) => {
      return item?.product?._id || item?.product || Math.random().toString(36);
    };

    const getProductName = (item) => {
      if (item?.product?.name) return item.product.name;
      if (item?.product) return 'Product Loading...';
      return 'Unknown Product';
    };

    const getVendorName = (item) => {
      return item?.product?.vendor?.name || item?.product?.vendor || null;
    };

    const safeQuantity = (item) => {
      return item?.quantity || 0;
    };

    const safeItemPrice = (item) => {
      const price = item?.price || 0;
      const quantity = safeQuantity(item);
      return (price * quantity).toFixed(2);
    };

    const safeTotalAmount = (order) => {
      return order?.totalAmount?.toFixed(2) || '0.00';
    };

    const getOrderId = (order) => {
      return order?.orderId || order?._id?.slice(-8).toUpperCase() || 'UNKNOWN';
    };

    const showDebugInfo = () => {
      debugInfo.value.show = true;
      debugInfo.value.user = user.email || 'No user found';
      debugInfo.value.hasToken = !!localStorage.getItem('token');
    };

    const retryLoad = () => {
      errorMessage.value = '';
      loadOrders();
    };

    const loadOrders = async () => {
      try {
        loading.value = true;
        errorMessage.value = '';
        
        const token = localStorage.getItem('token');
        if (!token) {
          errorMessage.value = 'Please log in to view your orders';
          loading.value = false;
          router.push('/login');
          return;
        }

        console.log('🔄 Loading orders...');
        console.log('🔑 Token:', token ? 'Present' : 'Missing');
        console.log('👤 User:', user);

        const response = await axios.get('http://localhost:5000/api/orders', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          timeout: 10000
        });

        console.log('📨 Orders API Response:', response);
        console.log('📊 Response data:', response.data);

        debugInfo.value.apiResponse = JSON.stringify(response.data, null, 2);

        // Handle different response formats
        if (response.data.orders) {
          orders.value = response.data.orders;
        } else if (Array.isArray(response.data)) {
          orders.value = response.data;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          orders.value = response.data.data;
        } else {
          console.warn('⚠️ Unexpected response format:', response.data);
          orders.value = [];
        }

        console.log(`✅ Loaded ${orders.value.length} orders`);

      } catch (error) {
        console.error('❌ Error loading orders:', error);
        
        if (error.response) {
          // Server responded with error status
          console.error('Error response:', error.response);
          
          switch (error.response.status) {
            case 401:
              errorMessage.value = 'Your session has expired. Please log in again.';
              localStorage.removeItem('token');
              localStorage.removeItem('user');
              router.push('/login');
              break;
            case 403:
              errorMessage.value = 'You do not have permission to view orders.';
              break;
            case 404:
              errorMessage.value = 'Orders endpoint not found. Please check the API URL.';
              break;
            case 500:
              errorMessage.value = 'Server error. Please try again later.';
              break;
            default:
              errorMessage.value = `Error ${error.response.status}: ${error.response.data?.message || 'Failed to load orders'}`;
          }
        } else if (error.request) {
          // Request was made but no response received
          errorMessage.value = 'Cannot connect to server. Please check your internet connection.';
          console.error('No response received:', error.request);
        } else {
          // Something else happened
          errorMessage.value = 'An unexpected error occurred. Please try again.';
          console.error('Error message:', error.message);
        }
        
        orders.value = [];
      } finally {
        loading.value = false;
      }
    };

    const loadNotifications = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;

        const response = await axios.get('http://localhost:5000/api/notifications', {
          params: { unreadOnly: true },
          headers: { Authorization: `Bearer ${token}` }
        });
        unreadNotifications.value = response.data.unreadCount || 0;
      } catch (error) {
        console.error('Error loading notifications:', error);
        unreadNotifications.value = 0;
      }
    };

    const formatDate = (dateString) => {
      if (!dateString) return 'Unknown date';
      try {
        return new Date(dateString).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch (error) {
        return 'Invalid date';
      }
    };

    const formatStatus = (status) => {
      const statusMap = {
        pending: 'Pending Payment',
        pending_confirmation: 'Pending Confirmation',
        confirmed: 'Confirmed',
        shipped: 'Shipped',
        delivered: 'Delivered',
        cancelled: 'Cancelled'
      };
      return statusMap[status] || status || 'Unknown';
    };

    const formatPaymentMethod = (method) => {
      const methodMap = {
        card: 'Credit Card',
        cash: 'Cash on Delivery',
        transfer: 'Bank Transfer',
        flutterwave: 'Flutterwave',
        paystack: 'Paystack'
      };
      return methodMap[method] || method || 'Unknown';
    };

    const confirmOrder = async (orderId) => {
      try {
        const token = localStorage.getItem('token');
        await axios.post(`http://localhost:5000/api/orders/${orderId}/confirm`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        await loadOrders();
        await loadNotifications();
        alert('Order confirmed successfully!');
      } catch (error) {
        console.error('Error confirming order:', error);
        const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Please try again';
        alert('Failed to confirm order: ' + errorMessage);
      }
    };

    const showShippingModalFn = (order) => {
      showShippingModal.value = order;
      shippingData.value = { trackingNumber: '' };
    };

    const updateOrderStatus = async (status) => {
      try {
        const token = localStorage.getItem('token');
        const orderId = showShippingModal.value._id;
        
        await axios.put(`http://localhost:5000/api/orders/${orderId}/status`, {
          status: status,
          trackingNumber: shippingData.value.trackingNumber
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        showShippingModal.value = null;
        await loadOrders();
        await loadNotifications();
        alert(`Order marked as ${status} successfully!`);
      } catch (error) {
        console.error('Error updating order status:', error);
        const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Please try again';
        alert(`Failed to update order status: ${errorMessage}`);
      }
    };

    const markAsDelivered = async (orderId) => {
      try {
        const token = localStorage.getItem('token');
        await axios.put(`http://localhost:5000/api/orders/${orderId}/status`, {
          status: 'delivered'
        }, {
          headers: { Authorization: `Bearer ${token}` }
        });
        await loadOrders();
        await loadNotifications();
        alert('Order marked as delivered successfully!');
      } catch (error) {
        console.error('Error marking order as delivered:', error);
        const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Please try again';
        alert('Failed to mark order as delivered: ' + errorMessage);
      }
    };

    const retryPayment = async (orderId) => {
      try {
        const token = localStorage.getItem('token');
        await axios.post(`http://localhost:5000/api/orders/${orderId}/retry-payment`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('Payment retry initiated. Please proceed with payment.');
      } catch (error) {
        console.error('Error retrying payment:', error);
        const errorMessage = error.response?.data?.message || error.response?.data?.error || 'Please try again';
        alert('Failed to retry payment: ' + errorMessage);
      }
    };

    onMounted(() => {
      console.log('OrderHistory component mounted');
      loadOrders();
      loadNotifications();
    });

    return {
      orders,
      showShippingModal,
      shippingData,
      unreadNotifications,
      loading,
      errorMessage,
      debugInfo,
      userRole,
      showVendorInfo,
      safeItems,
      getItemKey,
      getProductName,
      getVendorName,
      safeQuantity,
      safeItemPrice,
      safeTotalAmount,
      getOrderId,
      formatDate,
      formatStatus,
      formatPaymentMethod,
      confirmOrder,
      showShippingModalFn,
      updateOrderStatus,
      markAsDelivered,
      retryPayment,
      loadNotifications,
      showDebugInfo,
      retryLoad
    };
  }
}
</script>

<style scoped>
/* Your existing styles remain the same, just adding debug styles */
.debug-info {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  color: #856404;
  padding: 15px;
  margin-bottom: 20px;
  border-radius: 5px;
}

.debug-info h4 {
  margin: 0 0 10px 0;
  color: #856404;
}

.debug-info p {
  margin: 5px 0;
  font-family: monospace;
}

.help-text {
  color: #7f8c8d;
  font-size: 0.9rem;
  margin: 10px 0;
}

/* Rest of your existing styles remain unchanged */
.order-history {
  padding: 2rem 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #7f8c8d;
}

.no-orders {
  text-align: center;
  padding: 3rem;
  color: #7f8c8d;
}

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.order-card {
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 1.5rem;
  border-left: 4px solid transparent;
}

.order-card.requires-action {
  border-left-color: #ffc107;
}

.order-card.pending-payment {
  border-left-color: #dc3545;
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.order-header h3 {
  margin: 0;
  color: #2c3e50;
}

.order-meta {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.order-status {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
  text-transform: capitalize;
}

.order-status.pending {
  background: #fff3cd;
  color: #856404;
}

.order-status.pending_confirmation {
  background: #fff3cd;
  color: #856404;
}

.order-status.confirmed {
  background: #d1ecf1;
  color: #0c5460;
}

.order-status.shipped {
  background: #d1ecf1;
  color: #0c5460;
}

.order-status.delivered {
  background: #d4edda;
  color: #155724;
}

.order-status.cancelled {
  background: #f8d7da;
  color: #721c24;
}

.order-date {
  color: #7f8c8d;
  font-size: 0.9rem;
}

.order-alert {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 15px;
  margin: 10px 0;
  border-radius: 5px;
}

.order-alert.alert-warning {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  color: #856404;
}

.order-alert.alert-danger {
  background: #f8d7da;
  border: 1px solid #f5c6cb;
  color: #721c24;
}

.order-alert.alert-info {
  background: #d1ecf1;
  border: 1px solid #bee5eb;
  color: #0c5460;
}

.order-items {
  margin-bottom: 1rem;
}

.order-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 0;
  border-bottom: 1px solid #f0f0f0;
}

.order-item:last-child {
  border-bottom: none;
}

.item-info {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.item-name {
  color: #2c3e50;
  font-weight: 500;
}

.item-vendor {
  font-size: 0.8rem;
  color: #7f8c8d;
  margin-top: 2px;
}

.item-quantity {
  color: #7f8c8d;
  margin: 0 1rem;
  min-width: 40px;
}

.item-price {
  font-weight: 500;
  color: #2c3e50;
  min-width: 80px;
  text-align: right;
}

.order-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 15px;
  padding-top: 15px;
  border-top: 1px solid #f0f0f0;
}

.order-total {
  text-align: left;
}

.payment-method {
  display: block;
  font-size: 0.8rem;
  color: #7f8c8d;
  margin-top: 2px;
}

.order-actions {
  display: flex;
  gap: 10px;
}

.notifications-alert {
  margin-bottom: 20px;
}

.alert {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 6px;
}

.alert-info {
  background: #d1ecf1;
  border: 1px solid #bee5eb;
  color: #0c5460;
}

.alert-danger {
  background: #f8d7da;
  border: 1px solid #f5c6cb;
  color: #721c24;
}

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  text-decoration: none;
  display: inline-block;
  text-align: center;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-success {
  background: #27ae60;
  color: white;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-outline {
  background: transparent;
  border: 1px solid currentColor;
  color: inherit;
}

.btn-sm {
  padding: 4px 8px;
  font-size: 12px;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background: white;
  border-radius: 10px;
  padding: 0;
  min-width: 400px;
  max-width: 90vw;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px;
  border-bottom: 1px solid #f0f0f0;
}

.modal-header h3 {
  margin: 0;
}

.btn-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #7f8c8d;
}

.modal-body {
  padding: 20px;
}

.form-group {
  margin-bottom: 15px;
}

.form-control {
  width: 100%;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 20px;
  border-top: 1px solid #f0f0f0;
}

@media (max-width: 768px) {
  .order-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .order-meta {
    width: 100%;
    justify-content: space-between;
  }
  
  .order-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
  
  .item-quantity {
    margin: 0;
  }
  
  .order-footer {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }
  
  .order-actions {
    width: 100%;
    justify-content: flex-start;
  }
  
  .modal {
    min-width: 90vw;
    margin: 20px;
  }
}

/* Icon styles */
.icon-bell::before { content: "🔔"; }
.icon-clock::before { content: "⏰"; }
.icon-alert::before { content: "⚠️"; }
.icon-truck::before { content: "🚚"; }
</style>