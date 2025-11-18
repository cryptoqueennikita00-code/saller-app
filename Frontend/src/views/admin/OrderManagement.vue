<template>
  <div class="order-management">
    <div class="container">
      <div class="page-header">
        <h1>Order Management</h1>
        <div class="header-actions">
          <div class="notification-badge" v-if="pendingCount > 0">
            {{ pendingCount }} Pending Orders
          </div>
          <button @click="loadOrders" class="btn btn-refresh" :disabled="loading">
            🔄 Refresh
          </button>
        </div>
      </div>

      <!-- Debug Info -->
      <div class="debug-info" v-if="debugMode">
        <h4>Debug Information:</h4>
        <p><strong>User ID:</strong> {{ user.id }}</p>
        <p><strong>User Role:</strong> {{ user.role }}</p>
        <p><strong>Total Orders:</strong> {{ orders.length }}</p>
        <p><strong>API Response:</strong> {{ apiResponse }}</p>
        <p><strong>Last Error:</strong> {{ lastError }}</p>
        <button @click="toggleDebug" class="btn btn-small">Hide Debug</button>
        <button @click="loadSampleData" class="btn btn-small">Load Sample Data</button>
        <button @click="testEndpoints" class="btn btn-small">Test Endpoints</button>
      </div>

      <!-- Stats Overview -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-icon pending">📋</div>
          <div class="stat-info">
            <h3>{{ stats.pendingOrders || 0 }}</h3>
            <p>Pending Confirmation</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon confirmed">✅</div>
          <div class="stat-info">
            <h3>{{ stats.confirmedOrders || 0 }}</h3>
            <p>Confirmed Orders</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon shipped">🚚</div>
          <div class="stat-info">
            <h3>{{ stats.shippedOrders || 0 }}</h3>
            <p>Shipped Orders</p>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon delivered">📦</div>
          <div class="stat-info">
            <h3>{{ stats.deliveredOrders || 0 }}</h3>
            <p>Delivered Orders</p>
          </div>
        </div>
      </div>

      <!-- Connection Status -->
      <div v-if="connectionStatus" class="connection-status" :class="connectionStatus.type">
        {{ connectionStatus.message }}
      </div>

      <!-- Orders List -->
      <div class="orders-section">
        <div class="section-header">
          <h2>Your Product Orders</h2>
          <div class="header-controls">
            <div class="filter-tabs">
              <button 
                v-for="tab in tabs" 
                :key="tab.id"
                :class="['tab-btn', { active: activeTab === tab.id }]"
                @click="activeTab = tab.id"
              >
                {{ tab.label }}
                <span class="tab-count" v-if="getOrderCount(tab.id) > 0">
                  ({{ getOrderCount(tab.id) }})
                </span>
              </button>
            </div>
            <div class="header-buttons">
              <button @click="toggleDebug" class="btn btn-outline btn-small">
                {{ debugMode ? 'Hide Debug' : 'Debug' }}
              </button>
              <button @click="showOfflineMode = !showOfflineMode" class="btn btn-outline btn-small">
                {{ showOfflineMode ? 'Online Mode' : 'Offline Mode' }}
              </button>
            </div>
          </div>
        </div>

        <!-- Offline Mode Notice -->
        <div v-if="showOfflineMode" class="offline-notice">
          <div class="offline-icon">🔧</div>
          <div class="offline-content">
            <h4>Offline Mode Active</h4>
            <p>Changes will be saved locally but won't sync with the server until you're back online.</p>
          </div>
        </div>

        <!-- Loading State -->
        <div v-if="loading" class="loading-state">
          <div class="spinner"></div>
          <p>Loading orders...</p>
        </div>

        <!-- Error State -->
        <div v-else-if="error" class="error-state">
          <div class="error-icon">⚠️</div>
          <h3>Unable to Load Orders</h3>
          <p>{{ error }}</p>
          <div class="error-actions">
            <button @click="loadOrders" class="btn btn-primary">Try Again</button>
            <button @click="loadSampleData" class="btn btn-outline">Use Sample Data</button>
            <button @click="showOfflineMode = true" class="btn btn-warning">Work Offline</button>
          </div>
        </div>

        <!-- No Orders State -->
        <div v-else-if="filteredOrders.length === 0" class="no-orders">
          <div class="no-orders-icon">📦</div>
          <h3>No Orders Found</h3>
          <p v-if="activeTab === 'all'">
            You don't have any orders containing your products yet.
          </p>
          <p v-else>
            No {{ activeTab }} orders found.
          </p>
          <div class="no-orders-actions">
            <router-link to="/products" class="btn btn-primary">
              Browse Products
            </router-link>
            <button @click="loadSampleData" class="btn btn-outline">
              Load Sample Data
            </button>
          </div>
        </div>

        <!-- Orders List -->
        <div v-else class="orders-list">
          <div 
            v-for="order in filteredOrders" 
            :key="order._id"
            class="order-card"
            :class="{ 'offline-order': showOfflineMode }"
          >
            <div class="order-header">
              <div class="order-info">
                <h3>Order #{{ order.orderId || order._id }}</h3>
                <p class="customer">
                  <strong>Customer:</strong> {{ order.customer?.name || 'N/A' }} 
                  <span v-if="order.customer?.email">({{ order.customer.email }})</span>
                </p>
                <p class="order-date">
                  <strong>Placed:</strong> {{ formatDate(order.createdAt) }}
                </p>
                <p class="payment-method" v-if="order.paymentMethod">
                  <strong>Payment:</strong> {{ order.paymentMethod }}
                </p>
                <p v-if="order.localUpdate" class="local-update">
                  ⚠️ Local update (not synced)
                </p>
              </div>
              <div class="order-status" :class="order.status">
                {{ order.status }}
              </div>
            </div>

            <div class="order-items">
              <h4>Order Items:</h4>
              <div 
                v-for="item in order.items" 
                :key="item.product?._id || item._id"
                class="order-item"
              >
                <div class="item-image" v-if="item.product?.images && item.product.images.length > 0">
                  <img 
                    :src="`http://localhost:5000/uploads/${item.product.images[0]}`" 
                    :alt="item.product.name"
                    @error="handleImageError"
                  >
                </div>
                <div class="item-image no-image" v-else>
                  📦
                </div>
                <div class="product-info">
                  <h4>{{ item.product?.name || 'Product Not Found' }}</h4>
                  <p class="product-meta">
                    Quantity: {{ item.quantity }} × ₦{{ item.price?.toFixed(2) || '0.00' }}
                    <span v-if="isMyProduct(item.product)" class="your-product">
                      ✅ Your Product
                    </span>
                    <span v-else class="not-your-product">
                      ❌ Not Your Product
                    </span>
                  </p>
                  <p class="item-total">
                    Item Total: ₦{{ ((item.quantity || 0) * (item.price || 0)).toFixed(2) }}
                  </p>
                </div>
              </div>
            </div>

            <div class="order-total">
              <strong>Total: ₦{{ order.totalAmount?.toFixed(2) || '0.00' }}</strong>
            </div>

            <div class="order-actions" v-if="hasManagePermission(order)">
              <button 
                v-if="order.status === 'pending'"
                @click="confirmOrder(order._id)"
                class="btn btn-primary"
                :disabled="actionLoading"
              >
                {{ showOfflineMode ? 'Confirm (Offline)' : 'Confirm Order' }}
              </button>

              <button 
                v-if="order.status === 'confirmed'"
                @click="shipOrder(order._id)"
                class="btn btn-warning"
                :disabled="actionLoading"
              >
                {{ showOfflineMode ? 'Ship (Offline)' : 'Mark as Shipped' }}
              </button>

              <button 
                v-if="order.status === 'shipped'"
                @click="deliverOrder(order._id)"
                class="btn btn-success"
                :disabled="actionLoading"
              >
                {{ showOfflineMode ? 'Deliver (Offline)' : 'Mark as Delivered' }}
              </button>

              <span 
                v-if="order.status === 'delivered'"
                class="status-badge delivered"
              >
                ✅ Completed
              </span>

              <button 
                v-if="order.localUpdate && !showOfflineMode"
                @click="syncOrder(order)"
                class="btn btn-outline btn-small"
              >
                Sync Now
              </button>
            </div>

            <div v-else class="no-permission">
              <span>⚠️ No permission to manage this order</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import axios from 'axios';

export default {
  name: 'OrderManagement',
  setup() {
    const orders = ref([]);
    const activeTab = ref('pending');
    const loading = ref(false);
    const actionLoading = ref(false);
    const user = ref(JSON.parse(localStorage.getItem('user') || '{}'));
    const stats = ref({});
    const pendingCount = ref(0);
    const error = ref('');
    const apiResponse = ref('');
    const debugMode = ref(false);
    const showOfflineMode = ref(false);
    const connectionStatus = ref(null);
    const lastError = ref('');
    const workingEndpoints = ref([]);

    const tabs = [
      { id: 'pending', label: 'Pending' },
      { id: 'confirmed', label: 'Confirmed' },
      { id: 'shipped', label: 'Shipped' },
      { id: 'delivered', label: 'Delivered' },
      { id: 'all', label: 'All Orders' }
    ];

    const filteredOrders = computed(() => {
      if (activeTab.value === 'all') return orders.value;
      return orders.value.filter(order => order.status === activeTab.value);
    });

    const getOrderCount = (status) => {
      if (status === 'all') return orders.value.length;
      return orders.value.filter(order => order.status === status).length;
    };

    const isMyProduct = (product) => {
      if (!product) return false;
      return product.addedBy === user.value.id;
    };

    const hasManagePermission = (order) => {
      return order.items.some(item => isMyProduct(item.product));
    };

    const testEndpoints = async () => {
      console.log('🧪 Testing API endpoints...');
      const endpoints = [
        'http://localhost:5000/api/orders/admin/orders',
        'http://localhost:5000/api/orders',
        'http://localhost:5000/api/orders/admin/orders/1/confirm',
        'http://localhost:5000/api/orders/1/status'
      ];

      workingEndpoints.value = [];

      for (const endpoint of endpoints) {
        try {
          const token = localStorage.getItem('token');
          const response = await axios.get(endpoint.replace('/1/confirm', '').replace('/1/status', ''), {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 5000
          });
          workingEndpoints.value.push(endpoint);
          console.log(`✅ Endpoint working: ${endpoint}`);
        } catch (err) {
          console.log(`❌ Endpoint failed: ${endpoint}`, err.message);
        }
      }

      if (workingEndpoints.value.length > 0) {
        connectionStatus.value = {
          type: 'success',
          message: `Found ${workingEndpoints.value.length} working endpoint(s)`
        };
      } else {
        connectionStatus.value = {
          type: 'error',
          message: 'No endpoints working. Please check your backend server.'
        };
      }
    };

    const loadOrders = async () => {
      try {
        loading.value = true;
        error.value = '';
        const token = localStorage.getItem('token');
        
        if (!token) {
          error.value = 'No authentication token found. Please login again.';
          return;
        }

        console.log('🔄 Loading admin orders...');

        // Load locally saved orders first
        const localOrders = localStorage.getItem('localOrders');
        if (localOrders) {
          const parsedOrders = JSON.parse(localOrders);
          orders.value = parsedOrders;
          console.log('📱 Loaded local orders:', parsedOrders.length);
        }

        // Try multiple endpoints to find working one
        const endpoints = [
          'http://localhost:5000/api/orders/admin/orders',
          'http://localhost:5000/api/orders'
        ];

        let success = false;

        for (const endpoint of endpoints) {
          try {
            console.log(`Trying endpoint: ${endpoint}`);
            const response = await axios.get(endpoint, {
              headers: { Authorization: `Bearer ${token}` },
              timeout: 10000
            });
            
            apiResponse.value = JSON.stringify(response.data, null, 2);
            
            if (response.data && (response.data.data || Array.isArray(response.data))) {
              const ordersData = response.data.data || response.data;
              const serverOrders = Array.isArray(ordersData) ? ordersData : [];
              
              // If using regular orders endpoint, filter to show only admin's products
              if (endpoint.includes('/api/orders') && !endpoint.includes('/admin')) {
                orders.value = serverOrders.filter(order => hasManagePermission(order));
              } else {
                orders.value = serverOrders;
              }
              
              // Merge with local orders, prioritizing server data
              mergeWithLocalOrders();
              
              console.log(`✅ Orders loaded from ${endpoint}:`, orders.value.length);
              success = true;
              workingEndpoints.value.push(endpoint);
              break;
            }
          } catch (endpointError) {
            console.log(`❌ Endpoint failed: ${endpoint}`, endpointError.message);
            lastError.value = endpointError.message;
            continue;
          }
        }

        if (!success) {
          if (orders.value.length === 0) {
            throw new Error('All order endpoints failed and no local data found.');
          } else {
            showOfflineMode.value = true;
            connectionStatus.value = {
              type: 'warning',
              message: 'Using local data - server connection failed'
            };
          }
        } else {
          connectionStatus.value = {
            type: 'success',
            message: 'Successfully connected to server'
          };
        }

        // Calculate pending count from loaded orders
        pendingCount.value = orders.value.filter(o => o.status === 'pending').length;
        calculateStats();
        saveOrdersLocally();
        
      } catch (err) {
        console.error('❌ Error loading orders:', err);
        error.value = err.response?.data?.message || err.message || 'Failed to load orders. Please check your connection.';
        lastError.value = err.message;
        
        if (orders.value.length > 0) {
          showOfflineMode.value = true;
          connectionStatus.value = {
            type: 'warning',
            message: 'Using local data - ' + err.message
          };
        }
      } finally {
        loading.value = false;
      }
    };

    const mergeWithLocalOrders = () => {
      const localOrders = JSON.parse(localStorage.getItem('localOrders') || '[]');
      
      localOrders.forEach(localOrder => {
        const serverOrder = orders.value.find(o => o._id === localOrder._id);
        if (!serverOrder) {
          // Add local order if not in server data
          orders.value.push(localOrder);
        } else if (localOrder.localUpdate) {
          // Keep local updates marked
          Object.assign(serverOrder, localOrder);
        }
      });
    };

    const saveOrdersLocally = () => {
      localStorage.setItem('localOrders', JSON.stringify(orders.value));
    };

    const calculateStats = () => {
      stats.value = {
        pendingOrders: orders.value.filter(o => o.status === 'pending').length,
        confirmedOrders: orders.value.filter(o => o.status === 'confirmed').length,
        shippedOrders: orders.value.filter(o => o.status === 'shipped').length,
        deliveredOrders: orders.value.filter(o => o.status === 'delivered').length
      };
    };

    const confirmOrder = async (orderId) => {
      await updateOrderStatus(orderId, 'confirm', 'confirmed', 'Order confirmed successfully!');
    };

    const shipOrder = async (orderId) => {
      await updateOrderStatus(orderId, 'ship', 'shipped', 'Order marked as shipped!');
    };

    const deliverOrder = async (orderId) => {
      await updateOrderStatus(orderId, 'deliver', 'delivered', 'Order marked as delivered!');
    };

    const updateOrderStatus = async (orderId, action, newStatus, successMessage) => {
      try {
        actionLoading.value = true;
        
        // Update UI immediately
        const order = orders.value.find(o => o._id === orderId);
        if (order) {
          order.status = newStatus;
          order.localUpdate = showOfflineMode.value;
          calculateStats();
          saveOrdersLocally();
        }

        if (showOfflineMode.value) {
          alert(`✅ ${successMessage} (Saved locally - will sync when online)`);
          return;
        }

        const token = localStorage.getItem('token');
        
        // Try different endpoint patterns
        const endpoints = [
          `http://localhost:5000/api/orders/admin/orders/${orderId}/${action}`,
          `http://localhost:5000/api/orders/${orderId}/status`,
          `http://localhost:5000/api/orders/${orderId}`
        ];

        let success = false;

        for (const endpoint of endpoints) {
          try {
            let payload = {};
            let method = 'put';
            
            if (endpoint.includes('/status')) {
              payload = { status: newStatus };
            } else if (endpoint.endsWith(`/${orderId}`)) {
              payload = { status: newStatus };
              method = 'patch';
            }
            
            const config = {
              headers: { Authorization: `Bearer ${token}` },
              timeout: 10000
            };

            let response;
            if (method === 'patch') {
              response = await axios.patch(endpoint, payload, config);
            } else {
              response = await axios.put(endpoint, payload, config);
            }
            
            // Clear local update flag on success
            if (order) {
              order.localUpdate = false;
              saveOrdersLocally();
            }
            
            alert(successMessage);
            success = true;
            workingEndpoints.value.push(endpoint);
            break;
          } catch (endpointError) {
            console.log(`Endpoint ${endpoint} failed:`, endpointError.message);
            lastError.value = endpointError.message;
            continue;
          }
        }

        if (!success) {
          showOfflineMode.value = true;
          connectionStatus.value = {
            type: 'warning',
            message: 'Action saved locally - server sync failed'
          };
          throw new Error(`Failed to sync ${action} with server. Working offline.`);
        }
        
      } catch (error) {
        console.error(`Error ${action} order:`, error);
        // Don't show alert for offline mode - it's expected
        if (!showOfflineMode.value) {
          alert(`⚠️ ${error.response?.data?.message || error.message}`);
        }
      } finally {
        actionLoading.value = false;
      }
    };

    const syncOrder = async (order) => {
      try {
        actionLoading.value = true;
        const token = localStorage.getItem('token');
        
        const response = await axios.patch(
          `http://localhost:5000/api/orders/${order._id}`,
          { status: order.status },
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 10000
          }
        );
        
        order.localUpdate = false;
        saveOrdersLocally();
        alert('✅ Order synced successfully with server!');
        
      } catch (error) {
        console.error('Error syncing order:', error);
        alert(`❌ Failed to sync: ${error.response?.data?.message || error.message}`);
      } finally {
        actionLoading.value = false;
      }
    };

    const formatDate = (dateString) => {
      if (!dateString) return 'N/A';
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const handleImageError = (event) => {
      event.target.style.display = 'none';
      event.target.parentElement.innerHTML = '<div class="item-image no-image">📦</div>';
    };

    // Sample data for testing
    const loadSampleData = () => {
      orders.value = [
        {
          _id: '1',
          orderId: 'ORD001',
          customer: { name: 'John Doe', email: 'john@example.com' },
          items: [
            {
              product: { 
                _id: 'p1', 
                name: 'Sample Product 1', 
                price: 29.99,
                images: [],
                addedBy: user.value.id 
              },
              quantity: 2,
              price: 29.99
            }
          ],
          totalAmount: 59.98,
          status: 'pending',
          paymentMethod: 'card',
          createdAt: new Date().toISOString()
        },
        {
          _id: '2',
          orderId: 'ORD002',
          customer: { name: 'Jane Smith', email: 'jane@example.com' },
          items: [
            {
              product: { 
                _id: 'p2', 
                name: 'Sample Product 2', 
                price: 49.99,
                images: [],
                addedBy: user.value.id 
              },
              quantity: 1,
              price: 49.99
            }
          ],
          totalAmount: 49.99,
          status: 'confirmed',
          paymentMethod: 'paystack',
          createdAt: new Date(Date.now() - 86400000).toISOString()
        }
      ];
      calculateStats();
      pendingCount.value = 1;
      error.value = '';
      saveOrdersLocally();
      console.log('✅ Sample data loaded');
    };

    const toggleDebug = () => {
      debugMode.value = !debugMode.value;
    };

    onMounted(() => {
      loadOrders();
      // Test endpoints on mount
      setTimeout(testEndpoints, 1000);
    });

    return {
      orders,
      activeTab,
      loading,
      actionLoading,
      user,
      stats,
      pendingCount,
      error,
      apiResponse,
      debugMode,
      showOfflineMode,
      connectionStatus,
      lastError,
      workingEndpoints,
      tabs,
      filteredOrders,
      getOrderCount,
      isMyProduct,
      hasManagePermission,
      loadOrders,
      confirmOrder,
      shipOrder,
      deliverOrder,
      syncOrder,
      formatDate,
      handleImageError,
      loadSampleData,
      toggleDebug,
      testEndpoints
    };
  }
}
</script>

<style scoped>

.connection-status {
  padding: 0.75rem 1rem;
  border-radius: 6px;
  margin-bottom: 1rem;
  font-weight: 500;
}

.connection-status.success {
  background: #d4edda;
  color: #155724;
  border: 1px solid #c3e6cb;
}

.connection-status.warning {
  background: #fff3cd;
  color: #856404;
  border: 1px solid #ffeaa7;
}

.connection-status.error {
  background: #f8d7da;
  color: #721c24;
  border: 1px solid #f5c6cb;
}

.offline-notice {
  display: flex;
  align-items: center;
  gap: 1rem;
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1.5rem;
}

.offline-icon {
  font-size: 1.5rem;
}

.offline-content h4 {
  margin: 0 0 0.25rem 0;
  color: #856404;
}

.offline-content p {
  margin: 0;
  color: #856404;
  font-size: 0.9rem;
}

.offline-order {
  border-left: 4px solid #ffc107;
  background: #fffdf6;
}

.local-update {
  color: #e67e22;
  font-size: 0.8rem;
  font-weight: bold;
  margin: 0.25rem 0 0 0;
}

.header-buttons {
  display: flex;
  gap: 0.5rem;
}


.order-management {
  padding: 2rem 0;
  min-height: 80vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  gap: 1rem;
}


.order-management {
  padding: 2rem 0;
  min-height: 80vh;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  gap: 1rem;
}

.page-header h1 {
  color: #2c3e50;
  margin: 0;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.notification-badge {
  background: #e74c3c;
  color: white;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-weight: bold;
  font-size: 0.9rem;
}

.btn-refresh {
  background: #3498db;
  color: white;
  border: none;
  padding: 0.5rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
}

.btn-refresh:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* Debug Info */
.debug-info {
  background: #f8f9fa;
  border: 1px solid #e9ecef;
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 2rem;
  font-family: 'Courier New', monospace;
  font-size: 0.8rem;
}

.debug-info h4 {
  margin: 0 0 0.5rem 0;
  color: #6c757d;
}

.debug-info p {
  margin: 0.25rem 0;
  word-break: break-all;
}

.btn-small {
  padding: 0.25rem 0.5rem;
  font-size: 0.8rem;
  margin-right: 0.5rem;
  margin-top: 0.5rem;
}

/* Stats Grid */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: transform 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-icon {
  font-size: 2rem;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
}

.stat-icon.pending { background: #fff3cd; }
.stat-icon.confirmed { background: #d1ecf1; }
.stat-icon.shipped { background: #d4edda; }
.stat-icon.delivered { background: #d1e7dd; }

.stat-info h3 {
  margin: 0;
  font-size: 1.8rem;
  color: #2c3e50;
  font-weight: 700;
}

.stat-info p {
  margin: 0;
  color: #7f8c8d;
  font-weight: 500;
}

/* Section Header */
.section-header {
  margin-bottom: 2rem;
}

.section-header h2 {
  color: #2c3e50;
  margin: 0 0 1rem 0;
}

.header-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.filter-tabs {
  display: flex;
  gap: 0.5rem;
  background: #f8f9fa;
  padding: 0.25rem;
  border-radius: 8px;
  flex-wrap: wrap;
}

.tab-btn {
  padding: 0.5rem 1rem;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.9rem;
  font-weight: 500;
}

.tab-btn.active {
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  color: #3498db;
}

.tab-count {
  font-size: 0.8rem;
  color: #6c757d;
}

/* Loading State */
.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  color: #6c757d;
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

/* Error State */
.error-state {
  text-align: center;
  padding: 3rem;
  background: #f8d7da;
  border: 1px solid #f5c6cb;
  border-radius: 8px;
  color: #721c24;
}

.error-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.error-state h3 {
  margin: 0 0 1rem 0;
}

.error-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-top: 1.5rem;
  flex-wrap: wrap;
}

/* No Orders State */
.no-orders {
  text-align: center;
  padding: 3rem;
  color: #6c757d;
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.no-orders-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  opacity: 0.5;
}

.no-orders h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.no-orders-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-top: 1.5rem;
  flex-wrap: wrap;
}

/* Orders List */
.orders-list {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.order-card {
  background: white;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  padding: 1.5rem;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.order-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(0,0,0,0.15);
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 1rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #eee;
  flex-wrap: wrap;
  gap: 1rem;
}

.order-info h3 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
  font-size: 1.2rem;
}

.customer, .order-date, .payment-method {
  margin: 0.25rem 0;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.order-status {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
  text-transform: capitalize;
  white-space: nowrap;
}

.order-status.pending { background: #fff3cd; color: #856404; }
.order-status.confirmed { background: #d1ecf1; color: #0c5460; }
.order-status.shipped { background: #d1ecf1; color: #0c5460; }
.order-status.delivered { background: #d4edda; color: #155724; }

.order-items {
  margin-bottom: 1rem;
}

.order-items h4 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
  font-size: 1rem;
  font-weight: 600;
}

.order-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 0;
  border-bottom: 1px solid #f0f0f0;
}

.order-item:last-child {
  border-bottom: none;
}

.item-image {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f8f9fa;
  flex-shrink: 0;
}

.item-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
}

.item-image.no-image {
  font-size: 1.5rem;
  background: #e9ecef;
  color: #6c757d;
}

.product-info {
  flex: 1;
}

.product-info h4 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
  font-size: 1rem;
}

.product-meta {
  margin: 0 0 0.25rem 0;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.your-product {
  color: #27ae60;
  font-weight: bold;
  margin-left: 0.5rem;
}

.not-your-product {
  color: #e74c3c;
  font-weight: bold;
  margin-left: 0.5rem;
}

.item-total {
  margin: 0;
  font-weight: bold;
  color: #2c3e50;
  font-size: 0.9rem;
}

.order-total {
  text-align: right;
  font-size: 1.1rem;
  font-weight: bold;
  color: #2c3e50;
  padding: 1rem 0;
  border-top: 2px solid #f0f0f0;
}

.order-actions {
  display: flex;
  gap: 0.5rem;
  justify-content: flex-end;
  padding-top: 1rem;
  border-top: 1px solid #eee;
  flex-wrap: wrap;
}

.no-permission {
  padding: 1rem 0;
  text-align: center;
  color: #e74c3c;
  font-size: 0.9rem;
  font-style: italic;
}

.status-badge {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
}

.status-badge.delivered {
  background: #d4edda;
  color: #155724;
}

/* Button Styles */
.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  font-size: 0.9rem;
  transition: all 0.3s ease;
  font-weight: 500;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
  transform: translateY(-1px);
}

.btn-warning {
  background: #f39c12;
  color: white;
}

.btn-warning:hover:not(:disabled) {
  background: #e67e22;
  transform: translateY(-1px);
}

.btn-success {
  background: #27ae60;
  color: white;
}

.btn-success:hover:not(:disabled) {
  background: #229954;
  transform: translateY(-1px);
}

.btn-outline {
  background: transparent;
  color: #6c757d;
  border: 1px solid #6c757d;
}

.btn-outline:hover {
  background: #6c757d;
  color: white;
  transform: translateY(-1px);
}

/* Responsive Design */
@media (max-width: 768px) {
  .page-header {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .header-controls {
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
  }
  
  .filter-tabs {
    width: 100%;
    justify-content: center;
  }
  
  .order-header {
    flex-direction: column;
  }
  
  .order-item {
    flex-direction: column;
    align-items: flex-start;
    text-align: left;
  }
  
  .order-actions {
    justify-content: flex-start;
  }
  
  .error-actions,
  .no-orders-actions {
    flex-direction: column;
    align-items: center;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>