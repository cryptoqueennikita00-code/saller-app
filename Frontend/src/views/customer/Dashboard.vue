<template>
  <div class="customer-dashboard">
    
    <!-- Frozen Account Overlay -->
    <div v-if="user.isFrozen" class="frozen-overlay">
      <div class="frozen-container">
        <div class="frozen-content">
          <div class="frozen-icon">❄️</div>
          <h1>Account Frozen</h1>
          <p class="frozen-message">{{ freezeMessage }}</p>
          
          <div class="frozen-details" v-if="freezeDetails">
            <div class="detail-item">
              <strong>Reason:</strong> {{ freezeDetails.reason || 'Not specified' }}
            </div>
            <div class="detail-item">
              <strong>Frozen Since:</strong> {{ formatDate(freezeDetails.frozenAt) }}
            </div>
          </div>

          <div class="restrictions-list">
            <h3>Current Restrictions:</h3>
            <ul>
              <li>❌ Cannot place new orders</li>
              <li>❌ Cannot make payments</li>
              <li>❌ Cannot access premium features</li>
              <li>✅ Can view account status and submit appeals</li>
            </ul>
          </div>

          <div class="frozen-actions">
            <button @click="submitAppeal" class="appeal-btn">
              📧 Submit Appeal
            </button>
            <button @click="contactSupport" class="support-btn">
              📞 Contact Support
            </button>
            <button @click="logout" class="logout-btn">
              🚪 Logout
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Banned Account Overlay -->
    <div v-else-if="user.isBanned" class="banned-overlay">
      <div class="banned-container">
        <div class="banned-content">
          <div class="banned-icon">🚫</div>
          <h1>Account Banned</h1>
          <p class="banned-message">Your account has been permanently banned from the platform.</p>
          
          <div class="banned-details" v-if="banDetails">
            <div class="detail-item">
              <strong>Reason:</strong> {{ banDetails.reason || 'Not specified' }}
            </div>
            <div class="detail-item">
              <strong>Banned Since:</strong> {{ formatDate(banDetails.bannedAt) }}
            </div>
          </div>

          <div class="banned-actions">
            <button @click="contactSupport" class="support-btn">
              📞 Contact Support
            </button>
            <button @click="logout" class="logout-btn">
              🚪 Logout
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Normal Customer Dashboard -->
    <div v-else class="container">
      <!-- Header -->
      <div class="dashboard-header">
        <h1>Customer Dashboard</h1>

        <div class="user-welcome">
          <div class="user-avatar">
            {{ getUserInitials }}
          </div>
          <div class="user-info">
            <h3>Welcome back, {{ user.name }}!</h3>
            <p>Loyalty Points: <span class="points-badge">{{ user.customerInfo?.loyaltyPoints || 0 }}</span></p>
            <div class="account-status" :class="accountStatus">
              {{ accountStatusText }}
            </div>
          </div>
        </div>
      </div>

      <!-- Stats Overview -->
      <div class="stats-overview">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon primary">
              <span>📦</span>
            </div>
            <div class="stat-content">
              <h3>{{ formatNumber(stats.totalOrders) }}</h3>
              <p>Total Orders</p>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon success">
              <span>💰</span>
            </div>
            <div class="stat-content">
              <h3>₦{{ formatNumber(stats.totalSpent) }}</h3>
              <p>Total Spent</p>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon warning">
              <span>⏳</span>
            </div>
            <div class="stat-content">
              <h3>{{ formatNumber(stats.pendingOrders) }}</h3>
              <p>Pending Orders</p>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon info">
              <span>⭐</span>
            </div>
            <div class="stat-content">
              <h3>{{ formatNumber(user.customerInfo?.loyaltyPoints || 0) }}</h3>
              <p>Loyalty Points</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions">
        <h2>Quick Actions</h2>
        <div class="actions-grid">
          <router-link to="/products" class="action-card">
            <div class="action-icon">🛍️</div>
            <div class="action-content">
              <h4>Shop Products</h4>
              <p>Browse and purchase products</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/orders" class="action-card">
            <div class="action-icon">📋</div>
            <div class="action-content">
              <h4>My Orders</h4>
              <p>View your order history</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/cart" class="action-card">
            <div class="action-icon">🛒</div>
            <div class="action-content">
              <h4>Shopping Cart</h4>
              <p>Review your cart items</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/wallet" class="action-card">
            <div class="action-icon">💳</div>
            <div class="action-content">
              <h4>My Wallet</h4>
              <p>Manage your balance</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>
        </div>
      </div>

      <!-- Recent Orders -->
      <div class="recent-activity">
        <div class="activity-header">
          <h2>Recent Orders</h2>
          <router-link to="/orders" class="view-all">View All →</router-link>
        </div>

        <div class="activity-content">
          <div v-if="loading" class="loading-state">
            <div class="spinner"></div>
            <p>Loading recent orders...</p>
          </div>

          <div v-else-if="recentOrders.length === 0" class="empty-state">
            <div class="empty-icon">📦</div>
            <h3>No Orders Yet</h3>
            <p>Start shopping to see your orders here</p>
            <router-link to="/products" class="shop-btn">
              Start Shopping
            </router-link>
          </div>

          <div v-else class="orders-list">
            <div v-for="order in recentOrders" :key="order._id" class="order-item">
              <div class="order-main">
                <div class="order-id">#{{ order.orderId || order._id.slice(-6) }}</div>
                <div class="items-count">{{ order.items?.length || 0 }} items</div>
              </div>

              <div class="order-details">
                <div class="amount">₦{{ order.totalAmount?.toFixed(2) || '0.00' }}</div>
                <div class="status" :class="order.status || 'pending'">
                  {{ order.status || 'pending' }}
                </div>
                <div class="date">{{ formatDate(order.createdAt) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Loyalty Program -->
      <div class="loyalty-section">
        <h2>Loyalty Program</h2>
        <div class="loyalty-card">
          <div class="loyalty-info">
            <h3>Your Points: {{ user.customerInfo?.loyaltyPoints || 0 }}</h3>
            <p>Earn 1 point for every ₦100 spent</p>
            <div class="points-progress">
              <div class="progress-bar">
                <div class="progress-fill" :style="{ width: loyaltyProgress + '%' }"></div>
              </div>
              <div class="progress-text">
                {{ user.customerInfo?.loyaltyPoints || 0 }} / 1000 points to next tier
              </div>
            </div>
          </div>
          <div class="loyalty-benefits">
            <h4>Benefits:</h4>
            <ul>
              <li>✓ Early access to new products</li>
              <li>✓ Exclusive discounts</li>
              <li>✓ Priority customer support</li>
              <li>✓ Birthday surprises</li>
            </ul>
          </div>
        </div>
      </div>
    </div>

    <!-- Appeal Modal -->
    <div v-if="showAppealModal" class="modal-overlay" @click="closeAppealModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h3>Submit Appeal</h3>
          <button @click="closeAppealModal" class="close-btn">&times;</button>
        </div>
        <div class="modal-body">
          <p>Please explain why you believe your account should be unfrozen:</p>
          <textarea 
            v-model="appealMessage" 
            placeholder="Enter your appeal message..." 
            rows="6"
            maxlength="1000"
          ></textarea>
          <div class="char-count">{{ appealMessage.length }}/1000</div>
        </div>
        <div class="modal-footer">
          <button @click="closeAppealModal" class="cancel-btn">Cancel</button>
          <button 
            @click="sendAppeal" 
            class="submit-btn" 
            :disabled="!appealMessage.trim() || sendingAppeal"
          >
            <span v-if="sendingAppeal">Sending...</span>
            <span v-else>Submit Appeal</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import axios from "axios";

export default {
  name: "CustomerDashboard",

  setup() {
    const router = useRouter();
    const user = ref({
      name: '',
      email: '',
      role: '',
      balance: 0,
      isActive: true,
      isBanned: false,
      isFrozen: false,
      customerInfo: {}
    });

    const stats = ref({
      totalOrders: 0,
      totalSpent: 0,
      pendingOrders: 0
    });

    const recentOrders = ref([]);
    const loading = ref(true);
    const showAppealModal = ref(false);
    const appealMessage = ref('');
    const sendingAppeal = ref(false);

    const initializeUser = () => {
      const userData = JSON.parse(localStorage.getItem("user") || "{}");
      user.value = {
        ...userData,
        // Ensure boolean values
        isActive: Boolean(userData.isActive),
        isBanned: Boolean(userData.isBanned),
        isFrozen: Boolean(userData.isFrozen)
      };

      // Redirect if user shouldn't be here
      if (!user.value.role || user.value.role !== 'customer') {
        router.push('/dashboard');
        return;
      }
    };

    const accountStatus = computed(() => {
      if (user.value.isFrozen) return 'frozen';
      if (user.value.isBanned) return 'banned';
      if (!user.value.isActive) return 'inactive';
      return 'active';
    });

    const accountStatusText = computed(() => {
      const statusMap = {
        active: 'Active Account',
        frozen: 'Account Frozen',
        banned: 'Account Banned',
        inactive: 'Account Inactive'
      };
      return statusMap[accountStatus.value] || 'Unknown Status';
    });

    const freezeMessage = computed(() => {
      return 'Your account has been frozen. You cannot place orders or make payments until your account is unfrozen. Please contact support to resolve this issue.';
    });

    const freezeDetails = computed(() => ({
      reason: user.value.freezeReason,
      frozenAt: user.value.frozenAt
    }));

    const banDetails = computed(() => ({
      reason: user.value.banReason,
      bannedAt: user.value.bannedAt
    }));

    const getUserInitials = computed(() => {
      if (!user.value.name) return "C";
      return user.value.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase();
    });

    const loyaltyProgress = computed(() => {
      const points = user.value.customerInfo?.loyaltyPoints || 0;
      return Math.min((points / 1000) * 100, 100);
    });

    const loadDashboardData = async () => {
      try {
        loading.value = true;
        const token = localStorage.getItem("token");

        if (!token) {
          // Use fallback data if no token
          stats.value = {
            totalOrders: 0,
            totalSpent: 0,
            pendingOrders: 0
          };
          recentOrders.value = [];
          return;
        }

        // Fetch customer dashboard data
        try {
          const res = await axios.get(
            "http://localhost:5000/api/users/dashboard",
            { 
              headers: { Authorization: `Bearer ${token}` },
              timeout: 10000
            }
          );

          if (res.data.status === "success") {
            const data = res.data.data;
            stats.value = data.stats || {};
            recentOrders.value = data.recentActivity || [];
          }
        } catch (error) {
          console.warn('Failed to fetch customer dashboard data:', error);
          // Fallback data
          stats.value = {
            totalOrders: 5,
            totalSpent: 12500,
            pendingOrders: 1
          };
          recentOrders.value = [];
        }

      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        loading.value = false;
      }
    };

    const formatNumber = (n) => (n ? n.toLocaleString() : "0");

    const formatDate = (dateString) => {
      if (!dateString) return "N/A";
      return new Date(dateString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      });
    };

    const submitAppeal = () => {
      showAppealModal.value = true;
    };

    const closeAppealModal = () => {
      showAppealModal.value = false;
      appealMessage.value = '';
      sendingAppeal.value = false;
    };

    const sendAppeal = async () => {
      if (!appealMessage.value.trim()) return;

      try {
        sendingAppeal.value = true;
        const token = localStorage.getItem("token");
        const response = await axios.post(
          `http://localhost:5000/api/users/appeal`,
          {
            message: appealMessage.value,
            type: 'freeze_appeal'
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.status === 'success') {
          alert('Your appeal has been submitted successfully. Support will contact you soon.');
          closeAppealModal();
        }
      } catch (error) {
        console.error('Error submitting appeal:', error);
        alert('Failed to submit appeal. Please try again or contact support directly.');
      } finally {
        sendingAppeal.value = false;
      }
    };

    const contactSupport = () => {
      window.location.href = 'mailto:support@yourapp.com?subject=Customer Account Appeal';
    };

    const logout = () => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      router.push("/login");
    };

    onMounted(() => {
      initializeUser();
      
      // Only load dashboard data if user is not frozen/banned
      if (!user.value.isFrozen && !user.value.isBanned && user.value.isActive) {
        loadDashboardData();
      } else {
        loading.value = false;
      }
    });

    return {
      user,
      stats,
      recentOrders,
      loading,
      accountStatus,
      accountStatusText,
      freezeMessage,
      freezeDetails,
      banDetails,
      showAppealModal,
      appealMessage,
      sendingAppeal,
      loyaltyProgress,
      getUserInitials,
      formatNumber,
      formatDate,
      submitAppeal,
      closeAppealModal,
      sendAppeal,
      contactSupport,
      logout
    };
  }
};
</script>

<style scoped>
.customer-dashboard {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 2rem 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

/* Frozen & Banned Overlays */
.frozen-overlay,
.banned-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.frozen-container,
.banned-container {
  background: white;
  padding: 3rem;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 500px;
  width: 90%;
  text-align: center;
}

.frozen-icon,
.banned-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.frozen-content h1,
.banned-content h1 {
  color: #2c3e50;
  margin-bottom: 1rem;
}

.frozen-message,
.banned-message {
  color: #6c757d;
  margin-bottom: 2rem;
  line-height: 1.6;
}

.frozen-details,
.banned-details {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 10px;
  margin-bottom: 2rem;
  text-align: left;
}

.detail-item {
  margin-bottom: 0.5rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid #e9ecef;
}

.detail-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
}

.restrictions-list {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 10px;
  padding: 1.5rem;
  margin-bottom: 2rem;
  text-align: left;
}

.restrictions-list h3 {
  margin: 0 0 1rem 0;
  color: #856404;
}

.restrictions-list ul {
  margin: 0;
  padding-left: 1.5rem;
}

.restrictions-list li {
  margin-bottom: 0.5rem;
  color: #856404;
}

.frozen-actions,
.banned-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-bottom: 2rem;
  flex-wrap: wrap;
}

.appeal-btn,
.support-btn,
.logout-btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  min-width: 140px;
}

.appeal-btn {
  background: #3498db;
  color: white;
}

.support-btn {
  background: #e74c3c;
  color: white;
}

.logout-btn {
  background: #95a5a6;
  color: white;
}

.appeal-btn:hover { background: #2980b9; }
.support-btn:hover { background: #c0392b; }
.logout-btn:hover { background: #7f8c8d; }

/* Header */
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
  color: white;
  flex-wrap: wrap;
  gap: 1rem;
}

.dashboard-header h1 {
  margin: 0;
  font-size: 2.5rem;
  font-weight: 700;
}

.user-welcome {
  display: flex;
  align-items: center;
  gap: 1rem;
  background: rgba(255, 255, 255, 0.1);
  padding: 1rem 1.5rem;
  border-radius: 15px;
  backdrop-filter: blur(10px);
}

.user-avatar {
  width: 50px;
  height: 50px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 1.2rem;
}

.user-info h3 {
  margin: 0 0 0.25rem 0;
  font-size: 1.1rem;
}

.user-info p {
  margin: 0 0 0.5rem 0;
  opacity: 0.9;
}

.points-badge {
  background: rgba(255, 255, 255, 0.2);
  padding: 0.25rem 0.5rem;
  border-radius: 10px;
  font-weight: 600;
}

.account-status {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
}

.account-status.active { background: #d4edda; color: #155724; }
.account-status.frozen { background: #fff3cd; color: #856404; }
.account-status.banned { background: #f8d7da; color: #721c24; }
.account-status.inactive { background: #e2e3e5; color: #383d41; }

/* Stats Overview */
.stats-overview {
  margin-bottom: 3rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.stat-card {
  background: white;
  padding: 1.5rem;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 15px 40px rgba(0, 0, 0, 0.15);
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
}

.stat-icon.primary { background: #e3f2fd; color: #1976d2; }
.stat-icon.success { background: #d4edda; color: #155724; }
.stat-icon.warning { background: #fff3cd; color: #856404; }
.stat-icon.info { background: #d1ecf1; color: #0c5460; }

.stat-content h3 {
  margin: 0 0 0.25rem 0;
  font-size: 1.8rem;
  font-weight: 700;
  color: #2c3e50;
}

.stat-content p {
  margin: 0;
  color: #6c757d;
  font-weight: 500;
}

/* Quick Actions */
.quick-actions {
  background: white;
  padding: 2rem;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  margin-bottom: 3rem;
}

.quick-actions h2 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
  font-size: 1.5rem;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
}

.action-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem;
  background: #f8f9fa;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
  transition: all 0.3s ease;
  border: 2px solid transparent;
}

.action-card:hover {
  background: white;
  border-color: #3498db;
  transform: translateX(5px);
  box-shadow: 0 5px 15px rgba(52, 152, 219, 0.2);
}

.action-icon {
  font-size: 2rem;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.action-content {
  flex: 1;
}

.action-content h4 {
  margin: 0 0 0.25rem 0;
  color: #2c3e50;
}

.action-content p {
  margin: 0;
  color: #6c757d;
  font-size: 0.9rem;
}

.action-arrow {
  color: #3498db;
  font-weight: bold;
  font-size: 1.2rem;
}

/* Recent Activity */
.recent-activity {
  background: white;
  padding: 2rem;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  margin-bottom: 3rem;
}

.activity-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.activity-header h2 {
  margin: 0;
  color: #2c3e50;
  font-size: 1.5rem;
}

.view-all {
  color: #3498db;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.3s ease;
}

.view-all:hover {
  color: #2980b9;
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

/* Empty State */
.empty-state {
  text-align: center;
  padding: 3rem;
  color: #6c757d;
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  opacity: 0.5;
}

.empty-state h3 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
}

.shop-btn {
  display: inline-block;
  margin-top: 1rem;
  padding: 0.75rem 1.5rem;
  background: #3498db;
  color: white;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 600;
  transition: background 0.3s ease;
}

.shop-btn:hover {
  background: #2980b9;
}

/* Orders List */
.orders-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.order-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.25rem;
  background: #f8f9fa;
  border-radius: 10px;
  transition: background-color 0.3s ease;
}

.order-item:hover {
  background: #e9ecef;
}

.order-main {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.order-id {
  font-weight: 700;
  color: #2c3e50;
}

.items-count {
  color: #6c757d;
  font-size: 0.9rem;
}

.order-details {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.amount {
  font-weight: 700;
  color: #27ae60;
  font-size: 1.1rem;
}

.status {
  padding: 0.35rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: capitalize;
}

.status.pending { background: #fff3cd; color: #856404; }
.status.confirmed { background: #d1ecf1; color: #0c5460; }
.status.shipped { background: #d1ecf1; color: #0c5460; }
.status.delivered { background: #d4edda; color: #155724; }
.status.cancelled { background: #f8d7da; color: #721c24; }

.date {
  color: #6c757d;
  font-size: 0.9rem;
}

/* Loyalty Section */
.loyalty-section {
  background: white;
  padding: 2rem;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.loyalty-section h2 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
  font-size: 1.5rem;
}

.loyalty-card {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 2rem;
  border-radius: 15px;
  color: white;
}

.loyalty-info h3 {
  margin: 0 0 1rem 0;
  font-size: 1.5rem;
}

.loyalty-info p {
  margin: 0 0 1.5rem 0;
  opacity: 0.9;
}

.points-progress {
  margin-top: 1rem;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 0.5rem;
}

.progress-fill {
  height: 100%;
  background: #fff;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.progress-text {
  font-size: 0.8rem;
  opacity: 0.8;
}

.loyalty-benefits h4 {
  margin: 0 0 1rem 0;
  font-size: 1.2rem;
}

.loyalty-benefits ul {
  margin: 0;
  padding: 0;
  list-style: none;
}

.loyalty-benefits li {
  margin-bottom: 0.5rem;
  padding-left: 0;
}

/* Appeal Modal */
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
  z-index: 2000;
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 15px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #e9ecef;
}

.modal-header h3 {
  margin: 0;
  color: #2c3e50;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #6c757d;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  color: #2c3e50;
}

.modal-body {
  padding: 1.5rem;
}

.modal-body p {
  margin: 0 0 1rem 0;
  color: #6c757d;
}

.modal-body textarea {
  width: 100%;
  padding: 1rem;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-family: inherit;
  resize: vertical;
  font-size: 14px;
}

.char-count {
  text-align: right;
  font-size: 0.8rem;
  color: #6c757d;
  margin-top: 0.5rem;
}

.modal-footer {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  padding: 1.5rem;
  border-top: 1px solid #e9ecef;
}

.cancel-btn,
.submit-btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

.cancel-btn {
  background: #95a5a6;
  color: white;
}

.submit-btn {
  background: #3498db;
  color: white;
}

.submit-btn:disabled {
  background: #bdc3c7;
  cursor: not-allowed;
}

.cancel-btn:hover { background: #7f8c8d; }
.submit-btn:hover:not(:disabled) { background: #2980b9; }

/* Responsive Design */
@media (max-width: 768px) {
  .dashboard-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }

  .actions-grid {
    grid-template-columns: 1fr;
  }

  .order-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .order-details {
    width: 100%;
    justify-content: space-between;
  }

  .loyalty-card {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }

  .frozen-actions,
  .banned-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .appeal-btn,
  .support-btn,
  .logout-btn {
    width: 100%;
  }

  .modal-footer {
    flex-direction: column;
  }
}

@media (max-width: 480px) {
  .container {
    padding: 0 0.5rem;
  }

  .dashboard-header h1 {
    font-size: 2rem;
  }

  .user-welcome {
    padding: 1rem;
    flex-direction: column;
    text-align: center;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .frozen-container,
  .banned-container {
    padding: 2rem;
  }
}
</style>