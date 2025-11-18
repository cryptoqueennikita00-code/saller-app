<template> 
  <div class="admin-dashboard">
    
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
            <div class="detail-item" v-if="freezeDetails.frozenByName">
              <strong>Frozen By:</strong> {{ freezeDetails.frozenByName }}
            </div>
          </div>

          <div class="frozen-actions">
            <button @click="submitAppeal" class="appeal-btn">
              📧 Submit Appeal
            </button>
            <button @click="logout" class="logout-btn">
              🚪 Logout
            </button>
          </div>

          <div class="support-info">
            <p>Need immediate assistance?</p>
            <p>Contact support: <strong>support@yourapp.com</strong></p>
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
          <p class="banned-message">Your account has been permanently banned.</p>
          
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

    <!-- Normal Admin Dashboard -->
    <div v-else class="container">
      <!-- Header -->
      <div class="dashboard-header">
        <h1>Admin Dashboard</h1>

        <div class="user-welcome">
          <div class="user-avatar">
            {{ getUserInitials }}
          </div>
          <div class="user-info">
            <h3>Welcome back, {{ user.name }}!</h3>
            <p>Role: <span class="role-badge">{{ user.role }}</span></p>
            
            <!-- Account Status Badge -->
            <div class="status-badges">
              <span v-if="!user.isActive" class="status-badge inactive">Inactive</span>
              <span v-else class="status-badge active">Active</span>
              
              <span v-if="user.restrictions" class="status-badge restrictions">
                Restrictions: {{ user.restrictions.canPerformActions ? 'None' : 'Limited' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Restriction Warning -->
      <div v-if="showRestrictionWarning" class="restriction-warning">
        <div class="warning-icon">⚠️</div>
        <div class="warning-content">
          <h4>Account Limitations</h4>
          <p>{{ restrictionMessage }}</p>
        </div>
      </div>

      <!-- Stats Overview -->
      <div class="stats-overview">
        <div class="stats-grid">

          <!-- Total Orders -->
          <div class="stat-card">
            <div class="stat-icon primary">
              <span>📦</span>
            </div>
            <div class="stat-content">
              <h3>{{ formatNumber(stats.totalOrders) }}</h3>
              <p>Total Orders</p>
            </div>
          </div>

          <!-- Pending Orders -->
          <div class="stat-card">
            <div class="stat-icon warning">
              <span>⏳</span>
            </div>
            <div class="stat-content">
              <h3>{{ formatNumber(stats.pendingOrders) }}</h3>
              <p>Pending Orders</p>
            </div>
          </div>

          <!-- Total Revenue -->
          <div class="stat-card">
            <div class="stat-icon success">
              <span>💰</span>
            </div>
            <div class="stat-content">
              <h3>₦{{ formatNumber(stats.totalRevenue) }}</h3>
              <p>Total Revenue</p>
            </div>
          </div>

          <!-- Total Users -->
          <div class="stat-card">
            <div class="stat-icon info">
              <span>👥</span>
            </div>
            <div class="stat-content">
              <h3>{{ formatNumber(stats.totalUsers) }}</h3>
              <p>Total Users</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions">
        <h2>Quick Actions</h2>

        <div class="actions-grid">

          <router-link to="/admin/orders" class="action-card" :class="{ disabled: !canPerformActions }">
            <div class="action-icon">📋</div>
            <div class="action-content">
              <h4>Manage Orders</h4>
              <p>View and process customer orders</p>
              <span v-if="!canPerformActions" class="disabled-text">Action disabled</span>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/manage-products" class="action-card" :class="{ disabled: !canPerformActions }">
            <div class="action-icon">🛍️</div>
            <div class="action-content">
              <h4>Manage Products</h4>
              <p>Add, edit, or remove products</p>
              <span v-if="!canPerformActions" class="disabled-text">Action disabled</span>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link v-if="isSuperAdmin" to="/admin/products" class="action-card" :class="{ disabled: !canPerformActions }">
            <div class="action-icon">📊</div>
            <div class="action-content">
              <h4>All Products</h4>
              <p>View all platform products</p>
              <span v-if="!canPerformActions" class="disabled-text">Action disabled</span>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link v-if="isSuperAdmin" to="/admin/manage-staff" class="action-card" :class="{ disabled: !canPerformActions }">
            <div class="action-icon">👥</div>
            <div class="action-content">
              <h4>Manage Staff</h4>
              <p>Add or manage admin staff</p>
              <span v-if="!canPerformActions" class="disabled-text">Action disabled</span>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link v-if="isSuperAdmin" to="/master-admin" class="action-card" :class="{ disabled: !canPerformActions }">
            <div class="action-icon">👑</div>
            <div class="action-content">
              <h4>Master Admin</h4>
              <p>Advanced platform analytics</p>
              <span v-if="!canPerformActions" class="disabled-text">Action disabled</span>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

          <router-link to="/dashboard" class="action-card">
            <div class="action-icon">👤</div>
            <div class="action-content">
              <h4>User Dashboard</h4>
              <p>Switch to user view</p>
            </div>
            <div class="action-arrow">→</div>
          </router-link>

        </div>
      </div>

      <!-- Recent Orders -->
      <div class="recent-activity">
        <div class="activity-header">
          <h2>Recent Orders</h2>
          <router-link to="/admin/orders" class="view-all" :class="{ disabled: !canPerformActions }">
            View All →
          </router-link>
        </div>

        <div class="activity-content">

          <div v-if="loading" class="loading-state">
            <div class="spinner"></div>
            <p>Loading recent orders...</p>
          </div>

          <div v-else-if="recentOrders.length === 0" class="empty-state">
            <div class="empty-icon">📦</div>
            <h3>No Recent Orders</h3>
            <p>Orders will appear here once customers place them</p>
          </div>

          <div v-else class="orders-list">
            <div v-for="order in recentOrders" :key="order._id" class="order-item">
              <div class="order-main">
                <div class="order-id">#{{ order.orderId || order._id }}</div>
                <div class="customer">{{ order.customer?.name || 'Customer' }}</div>
              </div>

              <div class="order-details">
                <div class="amount">
                  ₦{{ order.totalAmount?.toFixed(2) || '0.00' }}
                </div>

                <div class="status" :class="order.status || 'pending'">
                  {{ order.status || 'pending' }}
                </div>

                <div class="date">
                  {{ formatDate(order.createdAt) }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Appeal Modal -->
      <div v-if="showAppealModal" class="modal-overlay">
        <div class="modal-content">
          <div class="modal-header">
            <h3>Submit Appeal</h3>
            <button @click="closeAppealModal" class="close-btn">&times;</button>
          </div>
          <div class="modal-body">
            <p>Please explain why you believe your account should be unfrozen:</p>
            <textarea v-model="appealMessage" placeholder="Enter your appeal message..." rows="6"></textarea>
          </div>
          <div class="modal-footer">
            <button @click="closeAppealModal" class="cancel-btn">Cancel</button>
            <button @click="sendAppeal" class="submit-btn" :disabled="!appealMessage.trim()">
              Submit Appeal
            </button>
          </div>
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
  name: "AdminDashboard",

  setup() {
    const router = useRouter();
    const user = ref({
      name: '',
      email: '',
      role: '',
      isActive: true,
      isBanned: false,
      isFrozen: false,
      freezeReason: '',
      frozenAt: null,
      frozenByName: '',
      banReason: '',
      bannedAt: null,
      restrictions: {
        canPerformActions: true,
        canAccessAdminPanel: true
      }
    });

    const stats = ref({
      totalOrders: 0,
      pendingOrders: 0,
      totalRevenue: 0,
      totalUsers: 0
    });

    const recentOrders = ref([]);
    const loading = ref(true);
    const showAppealModal = ref(false);
    const appealMessage = ref('');

    const initializeUser = () => {
      const userData = JSON.parse(localStorage.getItem("user") || "{}");
      
      // Enhanced user data with restriction checks
      user.value = {
        ...userData,
        restrictions: computeUserRestrictions(userData),
        // Ensure boolean values
        isActive: Boolean(userData.isActive),
        isBanned: Boolean(userData.isBanned),
        isFrozen: Boolean(userData.isFrozen)
      };

      // Redirect if user shouldn't be here
      if (!user.value.role || !['admin', 'super_admin', 'master_admin'].includes(user.value.role)) {
        router.push('/dashboard');
        return;
      }
    };

    const loadStats = async () => {
  try {
    const response = await adminAPI.getDashboardStats();
    // OR use the simple test endpoint
    // const response = await adminAPI.getSimpleStats();
    stats.value = response.data.stats;
  } catch (err) {
    console.error('Failed to fetch stats:', err);
    // Use fallback data
    stats.value = {
      totalUsers: 0,
      totalProducts: 0,
      totalOrders: 0,
      totalRevenue: 0
    };
  }
};

// Test if JWT is working
const testAuth = async () => {
  try {
    const response = await adminAPI.getTest();
    console.log('✅ JWT is working:', response.data);
  } catch (err) {
    console.error('❌ JWT test failed:', err);
  }
  };

    const computeUserRestrictions = (userData) => {
      const isActive = Boolean(userData.isActive);
      const isBanned = Boolean(userData.isBanned);
      const isFrozen = Boolean(userData.isFrozen);

      return {
        canPerformActions: isActive && !isBanned && !isFrozen,
        canAccessAdminPanel: isActive && !isBanned && !isFrozen,
        canCreateVendors: isActive && !isBanned && !isFrozen && ['admin', 'super_admin', 'master_admin'].includes(userData.role),
        canManageProducts: isActive && !isBanned && !isFrozen
      };
    };

    const isSuperAdmin = computed(() =>
      ["super_admin", "master_admin"].includes(user.value.role)
    );

    const canPerformActions = computed(() => 
      user.value.restrictions?.canPerformActions || false
    );

    const showRestrictionWarning = computed(() => 
      !user.value.isActive || user.value.isBanned || user.value.isFrozen
    );

    const restrictionMessage = computed(() => {
      if (user.value.isBanned) {
        return 'Your account has been banned. Please contact support.';
      }
      if (user.value.isFrozen) {
        return 'Your account has been frozen. Administrative privileges are suspended.';
      }
      if (!user.value.isActive) {
        return 'Your account is inactive. Please contact support.';
      }
      return '';
    });

    const freezeMessage = computed(() => {
      if (!user.value.isFrozen) return '';
      
      const messages = {
        admin: 'Your admin account has been frozen. You can only login to view this message. All admin privileges are suspended. Please contact support to resolve this issue.',
        super_admin: 'Your super admin account has been frozen. All administrative access has been restricted. Contact system administrator.',
        master_admin: 'Your master admin account has been frozen. All administrative access has been restricted. Contact system administrator.'
      };
      
      return messages[user.value.role] || 'Your account has been frozen. Please contact support.';
    });

    const freezeDetails = computed(() => ({
      reason: user.value.freezeReason,
      frozenAt: user.value.frozenAt,
      frozenByName: user.value.frozenByName
    }));

    const banDetails = computed(() => ({
      reason: user.value.banReason,
      bannedAt: user.value.bannedAt
    }));

    const getUserInitials = computed(() => {
      if (!user.value.name) return "A";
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

        if (!token || !canPerformActions.value) {
          // Use fallback data if no token or restricted
          stats.value = {
            totalOrders: 42,
            pendingOrders: 8,
            totalRevenue: 12500,
            totalUsers: 156
          };
          recentOrders.value = [];
          return;
        }

        // Fetch stats
        try {
          const res = await axios.get(
            "http://localhost:5000/api/admin/dashboard",
            { 
              headers: { Authorization: `Bearer ${token}` },
              timeout: 10000
            }
          );

          if (res.data.status === "success") {
            stats.value = res.data.data.stats;
          }
        } catch (error) {
          console.warn('Failed to fetch stats, using fallback data:', error);
          // Fallback data
          stats.value = {
            totalOrders: 42,
            pendingOrders: 8,
            totalRevenue: 12500,
            totalUsers: 156
          };
        }

        // Fetch recent orders only if user can perform actions
        if (canPerformActions.value) {
          try {
            const ordersRes = await axios.get(
              "http://localhost:5000/api/orders/admin/orders",
              { 
                headers: { Authorization: `Bearer ${token}` },
                timeout: 10000
              }
            );

            if (ordersRes.data.status === "success") {
              recentOrders.value = ordersRes.data.data.slice(0, 5);
            }
          } catch (error) {
            console.warn('Failed to fetch recent orders:', error);
            recentOrders.value = [];
          }
        } else {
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
        year: "numeric",
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    const submitAppeal = () => {
      showAppealModal.value = true;
    };

    const closeAppealModal = () => {
      showAppealModal.value = false;
      appealMessage.value = '';
    };

    const sendAppeal = async () => {
      if (!appealMessage.value.trim()) return;

      try {
        const token = localStorage.getItem("token");
        const response = await axios.post(
          `http://localhost:5000/api/users/${user.value._id}/appeal`,
          {
            appealMessage: appealMessage.value,
            type: 'freeze_appeal'
          },
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );

        if (response.data.success) {
          alert('Your appeal has been submitted successfully. Support will contact you soon.');
          closeAppealModal();
        }
      } catch (error) {
        console.error('Error submitting appeal:', error);
        alert('Failed to submit appeal. Please try again or contact support directly.');
      }
    };

    const contactSupport = () => {
      window.location.href = 'mailto:support@yourapp.com?subject=Account Ban Appeal';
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
      isSuperAdmin,
      canPerformActions,
      showRestrictionWarning,
      restrictionMessage,
      freezeMessage,
      freezeDetails,
      banDetails,
      showAppealModal,
      appealMessage,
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
.admin-dashboard {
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
}

.detail-item:last-child {
  margin-bottom: 0;
}

.frozen-actions,
.banned-actions {
  display: flex;
  gap: 1rem;
  justify-content: center;
  margin-bottom: 2rem;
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
  align-items: center;
  margin-bottom: 2rem;
  color: white;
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
  margin: 0;
  opacity: 0.9;
}

.role-badge {
  background: rgba(255, 255, 255, 0.2);
  padding: 0.25rem 0.5rem;
  border-radius: 20px;
  font-size: 0.8rem;
  text-transform: capitalize;
}

.status-badges {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.status-badge {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: 600;
}

.status-badge.active { background: #d4edda; color: #155724; }
.status-badge.inactive { background: #f8d7da; color: #721c24; }
.status-badge.restrictions { background: #fff3cd; color: #856404; }

/* Restriction Warning */
.restriction-warning {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 10px;
  padding: 1rem;
  margin-bottom: 2rem;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.warning-icon {
  font-size: 1.5rem;
}

.warning-content h4 {
  margin: 0 0 0.25rem 0;
  color: #856404;
}

.warning-content p {
  margin: 0;
  color: #856404;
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
.stat-icon.warning { background: #fff3cd; color: #856404; }
.stat-icon.success { background: #d4edda; color: #155724; }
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
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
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
  position: relative;
}

.action-card:hover:not(.disabled) {
  background: white;
  border-color: #3498db;
  transform: translateX(5px);
  box-shadow: 0 5px 15px rgba(52, 152, 219, 0.2);
}

.action-card.disabled {
  opacity: 0.6;
  cursor: not-allowed;
  background: #e9ecef;
}

.action-card.disabled:hover {
  transform: none;
  border-color: transparent;
  box-shadow: none;
}

.disabled-text {
  font-size: 0.8rem;
  color: #e74c3c;
  font-weight: 600;
  margin-top: 0.25rem;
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

.action-card.disabled .action-arrow {
  color: #95a5a6;
}

/* Recent Activity */
.recent-activity {
  background: white;
  padding: 2rem;
  border-radius: 15px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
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

.view-all:hover:not(.disabled) {
  color: #2980b9;
}

.view-all.disabled {
  color: #95a5a6;
  cursor: not-allowed;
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
    gap: 1rem;
    text-align: center;
  }

  .dashboard-header h1 {
    font-size: 2rem;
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

  .activity-header {
    flex-direction: column;
    gap: 1rem;
    align-items: flex-start;
  }

  .frozen-actions,
  .banned-actions {
    flex-direction: column;
  }

  .modal-footer {
    flex-direction: column;
  }

  .frozen-container,
  .banned-container {
    padding: 2rem;
    margin: 1rem;
  }
}
</style>