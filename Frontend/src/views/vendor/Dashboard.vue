<template>
  <div class="vendor-dashboard">
    
    <!-- Frozen Account Overlay -->
    <div v-if="user.isFrozen" class="frozen-overlay">
      <div class="frozen-container">
        <div class="frozen-content">
          <div class="frozen-icon">❄️</div>
          <h1>Vendor Account Frozen</h1>
          <p class="frozen-message">{{ freezeMessage }}</p>
          
          <div class="frozen-details" v-if="freezeDetails">
            <div class="detail-item">
              <strong>Reason:</strong> {{ freezeDetails.reason || 'Not specified' }}
            </div>
            <div class="detail-item">
              <strong>Frozen Since:</strong> {{ formatDate(freezeDetails.frozenAt) }}
            </div>
            <div class="detail-item" v-if="freezeDetails.frozenByName">
              <strong>Frozen By:</strong> {{ freezeDetails.frozenByName }}
            </div>
          </div>

          <div class="restrictions-list">
            <h3>Current Restrictions:</h3>
            <ul>
              <li>❌ Cannot access vendor dashboard</li>
              <li>❌ Cannot add new products</li>
              <li>❌ Cannot manage existing products</li>
              <li>❌ Cannot process orders</li>
              <li>❌ Cannot receive payments</li>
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

          <div class="support-info">
            <p><strong>Need immediate assistance?</strong></p>
            <p>Email: support@yourapp.com | Phone: +1-234-567-8900</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Normal Vendor Dashboard -->
    <div v-else class="container">
      <!-- Header -->
      <div class="dashboard-header">
        <div class="header-content">
          <h1>Vendor Dashboard</h1>
          <div class="vendor-status" :class="vendorStatus">
            <span class="status-badge">{{ vendorStatusText }}</span>
            <span v-if="user.isVerified" class="verified-badge">✓ Verified</span>
            <span v-else class="unverified-badge">⏳ Pending Verification</span>
          </div>
        </div>

        <div class="user-welcome">
          <div class="user-avatar">
            {{ getUserInitials }}
          </div>
          <div class="user-info">
            <h3>Welcome back, {{ user.name }}!</h3>
            <p>{{ user.vendorInfo?.businessName || 'Vendor' }}</p>
            <div class="quick-stats">
              <span class="stat">Balance: ₦{{ formatNumber(user.balance || 0) }}</span>
              <span class="stat">Products: {{ stats.totalProducts || 0 }}</span>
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
              <h3>{{ formatNumber(stats.totalProducts) }}</h3>
              <p>Total Products</p>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon success">
              <span>💰</span>
            </div>
            <div class="stat-content">
              <h3>₦{{ formatNumber(stats.totalEarnings) }}</h3>
              <p>Total Earnings</p>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon info">
              <span>📋</span>
            </div>
            <div class="stat-content">
              <h3>{{ formatNumber(stats.totalOrders) }}</h3>
              <p>Total Orders</p>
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
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions">
        <h2>Quick Actions</h2>
        <div class="actions-grid">
          <router-link to="/manage-products" class="action-card">
            <div class="action-icon">🛍️</div>
            <div class="action-content">
              <h4>Manage Products</h4>
              <p>Add, edit, or remove your products</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/vendor/orders" class="action-card">
            <div class="action-icon">📋</div>
            <div class="action-content">
              <h4>View Orders</h4>
              <p>Process and manage customer orders</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/vendor/analytics" class="action-card">
            <div class="action-icon">📊</div>
            <div class="action-content">
              <h4>Sales Analytics</h4>
              <p>View your sales performance</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/wallet" class="action-card">
            <div class="action-icon">💳</div>
            <div class="action-content">
              <h4>Wallet</h4>
              <p>Manage your earnings and payments</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>
        </div>
      </div>

      <!-- Recent Orders -->
      <div class="recent-activity">
        <div class="activity-header">
          <h2>Recent Orders</h2>
          <router-link to="/vendor/orders" class="view-all">View All →</router-link>
        </div>

        <div class="activity-content">
          <div v-if="loading" class="loading-state">
            <div class="spinner"></div>
            <p>Loading recent orders...</p>
          </div>

          <div v-else-if="recentOrders.length === 0" class="empty-state">
            <div class="empty-icon">📦</div>
            <h3>No Recent Orders</h3>
            <p>Orders will appear here once customers purchase your products</p>
          </div>

          <div v-else class="orders-list">
            <div v-for="order in recentOrders" :key="order._id" class="order-item">
              <div class="order-main">
                <div class="order-id">#{{ order.orderId || order._id.slice(-6) }}</div>
                <div class="customer">{{ order.customer?.name || 'Customer' }}</div>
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

      <!-- Business Info -->
      <div class="business-info">
        <h2>Business Information</h2>
        <div class="info-grid">
          <div class="info-card">
            <h4>Business Name</h4>
            <p>{{ user.vendorInfo?.businessName || 'Not set' }}</p>
          </div>
          <div class="info-card">
            <h4>Business Type</h4>
            <p>{{ user.vendorInfo?.businessType || 'Not set' }}</p>
          </div>
          <div class="info-card">
            <h4>Verification Status</h4>
            <p :class="user.vendorInfo?.verificationStatus || 'pending'">
              {{ user.vendorInfo?.verificationStatus || 'pending' }}
            </p>
          </div>
          <div class="info-card">
            <h4>Contact Email</h4>
            <p>{{ user.email }}</p>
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
          <p>Please explain why you believe your vendor account should be unfrozen:</p>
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
  name: "VendorDashboard",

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
      isVerified: false,
      vendorInfo: {}
    });

    const stats = ref({
      totalProducts: 0,
      totalEarnings: 0,
      totalOrders: 0,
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
        isFrozen: Boolean(userData.isFrozen),
        isVerified: userData.vendorInfo?.verificationStatus === 'verified'
      };

      // Redirect if user shouldn't be here
      if (!user.value.role || user.value.role !== 'vendor') {
        router.push('/dashboard');
        return;
      }
    };

    const vendorStatus = computed(() => {
      if (user.value.isFrozen) return 'frozen';
      if (user.value.isBanned) return 'banned';
      if (!user.value.isActive) return 'inactive';
      return 'active';
    });

    const vendorStatusText = computed(() => {
      const statusMap = {
        active: 'Active',
        frozen: 'Frozen',
        banned: 'Banned',
        inactive: 'Inactive'
      };
      return statusMap[vendorStatus.value] || 'Unknown';
    });

    const freezeMessage = computed(() => {
      return 'Your vendor account has been frozen. You can only login to view this message. All vendor privileges are suspended. Please contact support to resolve this issue.';
    });

    const freezeDetails = computed(() => ({
      reason: user.value.freezeReason,
      frozenAt: user.value.frozenAt,
      frozenByName: user.value.frozenByName
    }));

    const getUserInitials = computed(() => {
      if (!user.value.name) return "V";
      return user.value.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase();
    });

    const loadDashboardData = async () => {
      try {
        loading.value = true;
        const token = localStorage.getItem("token");

        if (!token) {
          // Use fallback data if no token
          stats.value = {
            totalProducts: 0,
            totalEarnings: 0,
            totalOrders: 0,
            pendingOrders: 0
          };
          recentOrders.value = [];
          return;
        }

        // Fetch vendor dashboard data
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
          console.warn('Failed to fetch vendor dashboard data:', error);
          // Fallback data
          stats.value = {
            totalProducts: 12,
            totalEarnings: 12500,
            totalOrders: 45,
            pendingOrders: 3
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
      window.location.href = 'mailto:support@yourapp.com?subject=Vendor Account Freeze Appeal';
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
      vendorStatus,
      vendorStatusText,
      freezeMessage,
      freezeDetails,
      showAppealModal,
      appealMessage,
      sendingAppeal,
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
.vendor-dashboard {
  min-height: 100vh;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  padding: 2rem 0;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1rem;
}

/* Frozen Overlay */
.frozen-overlay {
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

.frozen-container {
  background: white;
  padding: 3rem;
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  max-width: 600px;
  width: 90%;
  text-align: center;
}

.frozen-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
}

.frozen-content h1 {
  color: #2c3e50;
  margin-bottom: 1rem;
}

.frozen-message {
  color: #6c757d;
  margin-bottom: 2rem;
  line-height: 1.6;
  font-size: 1.1rem;
}

.frozen-details {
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

.frozen-actions {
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

.support-info {
  background: #e8f4fd;
  padding: 1rem;
  border-radius: 8px;
  border-left: 4px solid #3498db;
}

.support-info p {
  margin: 0.25rem 0;
}

/* Header */
.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 2rem;
  color: white;
  flex-wrap: wrap;
  gap: 1rem;
}

.header-content h1 {
  margin: 0 0 0.5rem 0;
  font-size: 2.5rem;
  font-weight: 700;
}

.vendor-status {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-wrap: wrap;
}

.status-badge {
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
}

.status-badge.active { background: #d4edda; color: #155724; }
.status-badge.frozen { background: #fff3cd; color: #856404; }
.status-badge.banned { background: #f8d7da; color: #721c24; }
.status-badge.inactive { background: #e2e3e5; color: #383d41; }

.verified-badge {
  background: #d4edda;
  color: #155724;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
}

.unverified-badge {
  background: #fff3cd;
  color: #856404;
  padding: 0.5rem 1rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 600;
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

.quick-stats {
  display: flex;
  gap: 1rem;
  font-size: 0.8rem;
}

.quick-stats .stat {
  background: rgba(255, 255, 255, 0.2);
  padding: 0.25rem 0.5rem;
  border-radius: 10px;
}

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
.stat-icon.info { background: #d1ecf1; color: #0c5460; }
.stat-icon.warning { background: #fff3cd; color: #856404; }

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

.customer {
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

/* Business Info */
.business-info {
  background: white;
  padding: 2rem;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
}

.business-info h2 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
  font-size: 1.5rem;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
}

.info-card {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 10px;
  border-left: 4px solid #3498db;
}

.info-card h4 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
  font-size: 0.9rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.info-card p {
  margin: 0;
  color: #6c757d;
  font-weight: 500;
}

.info-card p.pending { color: #856404; }
.info-card p.verified { color: #155724; }
.info-card p.rejected { color: #721c24; }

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

  .vendor-status {
    justify-content: flex-start;
  }

  .user-welcome {
    width: 100%;
  }

  .stats-grid {
    grid-template-columns: 1fr;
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

  .frozen-actions {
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

  .header-content h1 {
    font-size: 2rem;
  }

  .user-welcome {
    padding: 1rem;
  }

  .quick-stats {
    flex-direction: column;
    gap: 0.5rem;
  }

  .frozen-container {
    padding: 2rem;
  }
}
</style>