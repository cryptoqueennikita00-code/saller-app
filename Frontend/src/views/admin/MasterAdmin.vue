<template>
  <div class="master-admin">
    <div class="admin-header">
      <div class="container">
        <h1>Master Admin Dashboard</h1>
        <div class="admin-info">
          <span class="welcome">Welcome, {{ user?.name }}</span>
          <span class="role-badge master_admin">Master Admin</span>
        </div>
      </div>
    </div>

    <div class="container">
      <!-- Quick Stats -->
      <div class="stats-section">
        <h2>System Overview</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-content">
              <h3>Total Users</h3>
              <p class="stat-value">{{ stats.totalUsers || 0 }}</p>
              <span class="stat-trend positive">+12%</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🛡️</div>
            <div class="stat-content">
              <h3>Admins</h3>
              <p class="stat-value">{{ stats.totalAdmins || 0 }}</p>
              <span class="stat-trend positive">+5%</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💰</div>
            <div class="stat-content">
              <h3>Total Revenue</h3>
              <p class="stat-value">₦{{ (stats.totalRevenue || 0).toLocaleString() }}</p>
              <span class="stat-trend positive">+18%</span>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">❄️</div>
            <div class="stat-content">
              <h3>Frozen Accounts</h3>
              <p class="stat-value">{{ stats.frozenAccounts || 0 }}</p>
              <span class="stat-trend negative">+2%</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="actions-section">
        <h2>Quick Actions</h2>
        <div class="actions-grid">
          <router-link to="/master-admin/users" class="action-card">
            <div class="action-icon">👥</div>
            <h3>Manage Users</h3>
            <p>View and manage all users and admins</p>
          </router-link>
          
          <router-link to="/admin/manage-staff" class="action-card">
            <div class="action-icon">🛡️</div>
            <h3>Manage Staff</h3>
            <p>Create and manage admin/vendor accounts</p>
          </router-link>
          
          <router-link to="/master-admin/transactions" class="action-card">
            <div class="action-icon">💸</div>
            <h3>Transactions</h3>
            <p>Monitor all financial transactions</p>
          </router-link>
          
          <router-link to="/admin/products" class="action-card">
            <div class="action-icon">📦</div>
            <h3>All Products</h3>
            <p>View and manage all products</p>
          </router-link>
        </div>
      </div>

      <!-- Recent Activity -->
      <div class="activity-section">
        <h2>Recent System Activity</h2>
        <div class="activity-list">
          <div class="activity-item" v-for="activity in recentActivity" :key="activity.id">
            <div class="activity-icon">{{ activity.icon }}</div>
            <div class="activity-details">
              <p class="activity-text">{{ activity.text }}</p>
              <span class="activity-time">{{ activity.time }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- System Warnings -->
      <div class="warnings-section" v-if="systemWarnings.length > 0">
        <h2>System Warnings</h2>
        <div class="warnings-list">
          <div class="warning-item" v-for="warning in systemWarnings" :key="warning.id">
            <div class="warning-icon">⚠️</div>
            <div class="warning-content">
              <h4>{{ warning.title }}</h4>
              <p>{{ warning.message }}</p>
            </div>
            <button class="warning-action" @click="resolveWarning(warning.id)">
              Resolve
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'MasterAdmin',
  setup() {
    const user = ref(JSON.parse(localStorage.getItem('user') || '{}'));
    const stats = ref({});
    const recentActivity = ref([]);
    const systemWarnings = ref([]);
    const router = useRouter();

    const loadDashboardData = async () => {
      try {
        // Load stats from API
        const response = await axios.get('http://localhost:5000/api/master-admin/dashboard');
        stats.value = response.data.data.stats;
        
        // Mock recent activity
        recentActivity.value = [
          {
            id: 1,
            icon: '👤',
            text: 'New user registration: john@example.com',
            time: '5 minutes ago'
          },
          {
            id: 2,
            icon: '🛒',
            text: 'New order #ORD-001 placed',
            time: '15 minutes ago'
          },
          {
            id: 3,
            icon: '💰',
            text: 'Withdrawal request processed: ₦50,000',
            time: '1 hour ago'
          },
          {
            id: 4,
            icon: '❄️',
            text: 'User account frozen: spam@example.com',
            time: '2 hours ago'
          }
        ];

        // Mock system warnings
        systemWarnings.value = [
          {
            id: 1,
            title: 'High System Load',
            message: 'Server CPU usage is above 80%'
          },
          {
            id: 2,
            title: 'Pending Withdrawals',
            message: '5 withdrawal requests awaiting approval'
          }
        ];

      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        // Set default stats if API fails
        stats.value = {
          totalUsers: 0,
          totalAdmins: 0,
          totalRevenue: 0,
          frozenAccounts: 0
        };
      }
    };

    const resolveWarning = (warningId) => {
      systemWarnings.value = systemWarnings.value.filter(w => w.id !== warningId);
      alert('Warning resolved successfully!');
    };

    onMounted(() => {
      loadDashboardData();
    });

    return {
      user,
      stats,
      recentActivity,
      systemWarnings,
      resolveWarning
    };
  }
}
</script>

<style scoped>
.master-admin {
  min-height: 100vh;
  background: #f8f9fa;
}

.admin-header {
  background: linear-gradient(135deg, #2c3e50, #34495e);
  color: white;
  padding: 30px 0;
  margin-bottom: 30px;
}

.admin-header .container {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.admin-header h1 {
  margin: 0;
  font-size: 2rem;
}

.admin-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.welcome {
  font-size: 1.1rem;
  opacity: 0.9;
}

.role-badge.master_admin {
  background: #9b59b6;
  color: white;
  padding: 5px 12px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
  text-transform: uppercase;
}

.stats-section {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

.stats-section h2 {
  color: #2c3e50;
  margin-bottom: 20px;
  font-size: 1.5rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 20px;
}

.stat-card {
  background: #f8f9fa;
  padding: 25px;
  border-radius: 8px;
  border-left: 4px solid #9b59b6;
  display: flex;
  align-items: center;
  gap: 15px;
  transition: transform 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-icon {
  font-size: 2.5rem;
  opacity: 0.8;
}

.stat-content h3 {
  color: #7f8c8d;
  font-size: 0.9rem;
  margin: 0 0 5px 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 1.8rem;
  font-weight: bold;
  color: #2c3e50;
  margin: 0 0 5px 0;
}

.stat-trend {
  font-size: 0.8rem;
  font-weight: bold;
}

.stat-trend.positive {
  color: #27ae60;
}

.stat-trend.negative {
  color: #e74c3c;
}

.actions-section {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

.actions-section h2 {
  color: #2c3e50;
  margin-bottom: 20px;
  font-size: 1.5rem;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 20px;
}

.action-card {
  background: #f8f9fa;
  padding: 25px;
  border-radius: 8px;
  text-decoration: none;
  color: inherit;
  transition: all 0.3s ease;
  border: 2px solid transparent;
  cursor: pointer;
}

.action-card:hover {
  background: #9b59b6;
  color: white;
  transform: translateY(-3px);
  box-shadow: 0 5px 15px rgba(155, 89, 182, 0.3);
}

.action-icon {
  font-size: 2.5rem;
  margin-bottom: 15px;
}

.action-card h3 {
  margin: 0 0 10px 0;
  font-size: 1.2rem;
}

.action-card p {
  margin: 0;
  opacity: 0.8;
  font-size: 0.9rem;
  line-height: 1.4;
}

.activity-section {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

.activity-section h2 {
  color: #2c3e50;
  margin-bottom: 20px;
  font-size: 1.5rem;
}

.activity-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.activity-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 15px;
  background: #f8f9fa;
  border-radius: 8px;
  transition: background-color 0.3s ease;
}

.activity-item:hover {
  background: #e9ecef;
}

.activity-icon {
  font-size: 1.5rem;
}

.activity-details {
  flex: 1;
}

.activity-text {
  color: #2c3e50;
  margin: 0 0 5px 0;
  font-weight: 500;
}

.activity-time {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.warnings-section {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.warnings-section h2 {
  color: #2c3e50;
  margin-bottom: 20px;
  font-size: 1.5rem;
}

.warnings-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.warning-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
}

.warning-icon {
  font-size: 1.5rem;
}

.warning-content {
  flex: 1;
}

.warning-content h4 {
  color: #856404;
  margin: 0 0 5px 0;
}

.warning-content p {
  color: #856404;
  margin: 0;
  opacity: 0.8;
}

.warning-action {
  background: #856404;
  color: white;
  border: none;
  padding: 8px 16px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  transition: background-color 0.3s ease;
}

.warning-action:hover {
  background: #6c4d03;
}

@media (max-width: 768px) {
  .admin-header .container {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .actions-grid {
    grid-template-columns: 1fr;
  }
  
  .warning-item {
    flex-direction: column;
    text-align: center;
    gap: 10px;
  }
}
</style>