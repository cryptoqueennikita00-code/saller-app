<template>
  <div class="user-management">
    <div class="admin-header">
      <div class="container">
        <h1>User Management</h1>
        <p>Manage all users, admins, and staff accounts</p>
      </div>
    </div>

    <div class="container">
      <!-- Stats Overview -->
      <div class="stats-section">
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-content">
              <h3>Total Users</h3>
              <p class="stat-value">{{ stats.totalUsers || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">👨‍💼</div>
            <div class="stat-content">
              <h3>Admins</h3>
              <p class="stat-value">{{ stats.totalAdmins || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🔒</div>
            <div class="stat-content">
              <h3>Banned Users</h3>
              <p class="stat-value">{{ stats.bannedUsers || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">❄️</div>
            <div class="stat-content">
              <h3>Frozen Accounts</h3>
              <p class="stat-value">{{ stats.frozenUsers || 0 }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Filters and Search -->
      <div class="filters-section">
        <div class="filters-row">
          <div class="search-box">
            <input 
              type="text" 
              v-model="filters.search" 
              placeholder="Search users by name, email, or phone..."
              class="search-input"
            >
            <i class="icon-search"></i>
          </div>
          
          <div class="filter-group">
            <select v-model="filters.role" class="filter-select">
              <option value="">All Roles</option>
              <option value="customer">Customer</option>
              <option value="vendor">Vendor</option>
              <option value="admin">Admin</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>
          
          <div class="filter-group">
            <select v-model="filters.status" class="filter-select">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="banned">Banned</option>
              <option value="frozen">Frozen</option>
            </select>
          </div>
          
          <button @click="resetFilters" class="btn btn-secondary">
            Reset Filters
          </button>
        </div>
      </div>

      <!-- Users Table -->
      <div class="users-section">
        <div class="section-header">
          <h2>Users List</h2>
          <div class="table-actions">
            <button @click="exportUsers" class="btn btn-outline">
              <i class="icon-export"></i> Export
            </button>
          </div>
        </div>

        <div v-if="loading" class="loading-state">
          <div class="loading-spinner"></div>
          <p>Loading users...</p>
        </div>

        <div v-else-if="filteredUsers.length === 0" class="empty-state">
          <i class="icon-users"></i>
          <h3>No users found</h3>
          <p>Try adjusting your search or filters</p>
        </div>

        <div v-else class="users-table-container">
          <table class="users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Balance</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="user in paginatedUsers" :key="user._id" class="user-row">
                <td class="user-info">
                  <div class="user-avatar">
                    {{ user.name.charAt(0).toUpperCase() }}
                  </div>
                  <div class="user-details">
                    <h4 class="user-name">{{ user.name }}</h4>
                    <p class="user-email">{{ user.email }}</p>
                    <p class="user-phone" v-if="user.phone">{{ user.phone }}</p>
                  </div>
                </td>
                <td>
                  <span class="role-badge" :class="user.role">{{ user.role }}</span>
                </td>
                <td>
                  <div class="status-indicators">
                    <span v-if="user.isBanned" class="status-badge banned">Banned</span>
                    <span v-if="user.isFrozen" class="status-badge frozen">Frozen</span>
                    <span v-if="!user.isActive" class="status-badge inactive">Inactive</span>
                    <span v-if="user.isActive && !user.isBanned && !user.isFrozen" class="status-badge active">Active</span>
                  </div>
                </td>
                <td>
                  <span class="balance">₦{{ (user.balance || 0).toLocaleString() }}</span>
                </td>
                <td>
                  <span class="join-date">{{ formatDate(user.createdAt) }}</span>
                </td>
                <td>
                  <div class="action-buttons">
                    <button @click="viewUserDetails(user)" class="btn-action view" title="View Details">
                      <i class="icon-eye"></i>
                    </button>
                    
                    <div class="dropdown-actions">
                      <button class="btn-action more" title="More Actions">
                        <i class="icon-more"></i>
                      </button>
                      <div class="dropdown-menu">
                        <button 
                          v-if="!user.isBanned" 
                          @click="banUser(user)" 
                          class="dropdown-item danger"
                        >
                          <i class="icon-ban"></i> Ban User
                        </button>
                        <button 
                          v-else 
                          @click="unbanUser(user)" 
                          class="dropdown-item success"
                        >
                          <i class="icon-unban"></i> Unban User
                        </button>
                        
                        <button 
                          v-if="!user.isFrozen" 
                          @click="freezeUser(user)" 
                          class="dropdown-item warning"
                        >
                          <i class="icon-freeze"></i> Freeze Account
                        </button>
                        <button 
                          v-else 
                          @click="unfreezeUser(user)" 
                          class="dropdown-item success"
                        >
                          <i class="icon-unfreeze"></i> Unfreeze Account
                        </button>
                        
                        <button 
                          @click="addWarning(user)" 
                          class="dropdown-item warning"
                        >
                          <i class="icon-warning"></i> Add Warning
                        </button>
                        
                        <div class="dropdown-divider"></div>
                        
                        <button 
                          v-if="user.role === 'admin' || user.role === 'vendor'" 
                          @click="deleteAdmin(user)" 
                          class="dropdown-item danger"
                        >
                          <i class="icon-delete"></i> Delete Admin
                        </button>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Pagination -->
          <div class="pagination">
            <button 
              @click="prevPage" 
              :disabled="currentPage === 1" 
              class="pagination-btn"
            >
              Previous
            </button>
            
            <span class="pagination-info">
              Page {{ currentPage }} of {{ totalPages }}
            </span>
            
            <button 
              @click="nextPage" 
              :disabled="currentPage === totalPages" 
              class="pagination-btn"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- User Details Modal -->
    <div v-if="selectedUser" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>User Details</h2>
          <button @click="closeModal" class="modal-close">×</button>
        </div>
        
        <div class="modal-body">
          <UserDetails :user="selectedUser" @user-updated="loadUsers" />
        </div>
      </div>
    </div>

    <!-- Ban User Modal -->
    <div v-if="showBanModal" class="modal-overlay" @click="closeBanModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>Ban User</h2>
          <button @click="closeBanModal" class="modal-close">×</button>
        </div>
        
        <div class="modal-body">
          <BanUserForm 
            :user="userToAction" 
            @banned="handleUserBanned" 
            @cancel="closeBanModal" 
          />
        </div>
      </div>
    </div>

    <!-- Warning Modal -->
    <div v-if="showWarningModal" class="modal-overlay" @click="closeWarningModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>Add Warning</h2>
          <button @click="closeWarningModal" class="modal-close">×</button>
        </div>
        
        <div class="modal-body">
          <AddWarningForm 
            :user="userToAction" 
            @warning-added="handleWarningAdded" 
            @cancel="closeWarningModal" 
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { masterAdminService } from '../../services/masterAdminService';
import UserDetails from '../../components/admin/UserDetails.vue';
import BanUserForm from '../../components/admin/BanUserForm.vue';
import AddWarningForm from '../../components/admin/AddWarningForm.vue';

export default {
  name: 'UserManagement',
  components: {
    UserDetails,
    BanUserForm,
    AddWarningForm
  },
  setup() {
    const users = ref([]);
    const stats = ref({});
    const loading = ref(false);
    const selectedUser = ref(null);
    const userToAction = ref(null);
    const showBanModal = ref(false);
    const showWarningModal = ref(false);
    
    const filters = ref({
      search: '',
      role: '',
      status: ''
    });
    
    const pagination = ref({
      currentPage: 1,
      pageSize: 10
    });

    const loadUsers = async () => {
      try {
        loading.value = true;
        const response = await masterAdminService.getUsers();
        users.value = response.data.users;
        stats.value = {
          totalUsers: response.data.pagination.total,
          totalAdmins: users.value.filter(u => u.role === 'admin').length,
          bannedUsers: users.value.filter(u => u.isBanned).length,
          frozenUsers: users.value.filter(u => u.isFrozen).length
        };
      } catch (error) {
        console.error('Error loading users:', error);
        alert('Failed to load users');
      } finally {
        loading.value = false;
      }
    };

    const filteredUsers = computed(() => {
      let filtered = users.value;

      if (filters.value.search) {
        const search = filters.value.search.toLowerCase();
        filtered = filtered.filter(user => 
          user.name.toLowerCase().includes(search) ||
          user.email.toLowerCase().includes(search) ||
          (user.phone && user.phone.includes(search))
        );
      }

      if (filters.value.role) {
        filtered = filtered.filter(user => user.role === filters.value.role);
      }

      if (filters.value.status) {
        if (filters.value.status === 'banned') {
          filtered = filtered.filter(user => user.isBanned);
        } else if (filters.value.status === 'frozen') {
          filtered = filtered.filter(user => user.isFrozen);
        } else if (filters.value.status === 'active') {
          filtered = filtered.filter(user => 
            user.isActive && !user.isBanned && !user.isFrozen
          );
        }
      }

      return filtered;
    });

    const paginatedUsers = computed(() => {
      const start = (pagination.value.currentPage - 1) * pagination.value.pageSize;
      const end = start + pagination.value.pageSize;
      return filteredUsers.value.slice(start, end);
    });

    const totalPages = computed(() => {
      return Math.ceil(filteredUsers.value.length / pagination.value.pageSize);
    });

    const nextPage = () => {
      if (pagination.value.currentPage < totalPages.value) {
        pagination.value.currentPage++;
      }
    };

    const prevPage = () => {
      if (pagination.value.currentPage > 1) {
        pagination.value.currentPage--;
      }
    };

    const resetFilters = () => {
      filters.value = {
        search: '',
        role: '',
        status: ''
      };
      pagination.value.currentPage = 1;
    };

    const viewUserDetails = (user) => {
      selectedUser.value = user;
    };

    const closeModal = () => {
      selectedUser.value = null;
    };

    const banUser = (user) => {
      userToAction.value = user;
      showBanModal.value = true;
    };

    const closeBanModal = () => {
      showBanModal.value = false;
      userToAction.value = null;
    };

    const handleUserBanned = () => {
      closeBanModal();
      loadUsers();
    };

    const unbanUser = async (user) => {
      if (confirm(`Are you sure you want to unban ${user.name}?`)) {
        try {
          await masterAdminService.unbanUser(user._id);
          alert('User unbanned successfully');
          loadUsers();
        } catch (error) {
          alert('Failed to unban user');
        }
      }
    };

    const freezeUser = async (user) => {
      const reason = prompt('Enter freeze reason:');
      if (reason) {
        try {
          await masterAdminService.freezeUser(user._id, { reason });
          alert('User account frozen successfully');
          loadUsers();
        } catch (error) {
          alert('Failed to freeze user account');
        }
      }
    };

    const unfreezeUser = async (user) => {
      if (confirm(`Are you sure you want to unfreeze ${user.name}'s account?`)) {
        try {
          await masterAdminService.unfreezeUser(user._id);
          alert('User account unfrozen successfully');
          loadUsers();
        } catch (error) {
          alert('Failed to unfreeze user account');
        }
      }
    };

    const addWarning = (user) => {
      userToAction.value = user;
      showWarningModal.value = true;
    };

    const closeWarningModal = () => {
      showWarningModal.value = false;
      userToAction.value = null;
    };

    const handleWarningAdded = () => {
      closeWarningModal();
      loadUsers();
    };

    const deleteAdmin = async (user) => {
      if (confirm(`Are you sure you want to delete admin ${user.name}? This action cannot be undone.`)) {
        try {
          await masterAdminService.deleteAdmin(user._id);
          alert('Admin deleted successfully');
          loadUsers();
        } catch (error) {
          alert('Failed to delete admin');
        }
      }
    };

    const exportUsers = () => {
      // Implement export functionality
      alert('Export functionality coming soon!');
    };

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    };

    onMounted(() => {
      loadUsers();
    });

    return {
      users: filteredUsers,
      paginatedUsers,
      stats,
      loading,
      filters,
      pagination,
      totalPages,
      selectedUser,
      userToAction,
      showBanModal,
      showWarningModal,
      loadUsers,
      nextPage,
      prevPage,
      resetFilters,
      viewUserDetails,
      closeModal,
      banUser,
      closeBanModal,
      handleUserBanned,
      unbanUser,
      freezeUser,
      unfreezeUser,
      addWarning,
      closeWarningModal,
      handleWarningAdded,
      deleteAdmin,
      exportUsers,
      formatDate
    };
  }
}
</script>

<style scoped>
.user-management {
  min-height: 100vh;
  background: #f8f9fa;
  padding-bottom: 50px;
}

.stats-section {
  margin-bottom: 30px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.stat-card {
  background: white;
  padding: 25px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 15px;
  border-left: 4px solid #3498db;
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
  margin: 0;
}

.filters-section {
  background: white;
  padding: 25px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

.filters-row {
  display: flex;
  gap: 15px;
  align-items: center;
  flex-wrap: wrap;
}

.search-box {
  position: relative;
  flex: 1;
  min-width: 300px;
}

.search-input {
  width: 100%;
  padding: 12px 15px 12px 40px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.3s ease;
}

.search-input:focus {
  outline: none;
  border-color: #3498db;
}

.search-box .icon-search {
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: #7f8c8d;
}

.filter-group {
  min-width: 150px;
}

.filter-select {
  width: 100%;
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 14px;
  background: white;
}

.users-section {
  background: white;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  overflow: hidden;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 25px;
  border-bottom: 1px solid #eee;
}

.section-header h2 {
  margin: 0;
  color: #2c3e50;
}

.loading-state {
  padding: 60px 20px;
  text-align: center;
  color: #7f8c8d;
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 15px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.empty-state {
  padding: 60px 20px;
  text-align: center;
  color: #7f8c8d;
}

.empty-state .icon-users {
  font-size: 3rem;
  margin-bottom: 15px;
  opacity: 0.5;
}

.users-table-container {
  overflow-x: auto;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
}

.users-table th {
  background: #f8f9fa;
  padding: 15px 12px;
  text-align: left;
  font-weight: 600;
  color: #2c3e50;
  border-bottom: 1px solid #eee;
  font-size: 0.9rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.users-table td {
  padding: 15px 12px;
  border-bottom: 1px solid #f8f9fa;
}

.user-row:hover {
  background: #f8f9fa;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-avatar {
  width: 40px;
  height: 40px;
  background: #3498db;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 1.1rem;
}

.user-details h4 {
  margin: 0 0 4px 0;
  color: #2c3e50;
  font-size: 1rem;
}

.user-email {
  margin: 0 0 2px 0;
  color: #7f8c8d;
  font-size: 0.85rem;
}

.user-phone {
  margin: 0;
  color: #7f8c8d;
  font-size: 0.8rem;
}

.role-badge {
  padding: 4px 8px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: bold;
  text-transform: uppercase;
}

.role-badge.customer {
  background: #e8f5e8;
  color: #27ae60;
}

.role-badge.vendor {
  background: #fff3cd;
  color: #856404;
}

.role-badge.admin {
  background: #d1ecf1;
  color: #0c5460;
}

.role-badge.super_admin {
  background: #e2e3ff;
  color: #6610f2;
}

.status-indicators {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.status-badge {
  padding: 3px 8px;
  border-radius: 8px;
  font-size: 0.7rem;
  font-weight: bold;
  text-align: center;
}

.status-badge.active {
  background: #d4edda;
  color: #155724;
}

.status-badge.banned {
  background: #f8d7da;
  color: #721c24;
}

.status-badge.frozen {
  background: #fff3cd;
  color: #856404;
}

.status-badge.inactive {
  background: #e2e3e5;
  color: #383d41;
}

.balance {
  font-weight: 600;
  color: #27ae60;
}

.join-date {
  color: #7f8c8d;
  font-size: 0.85rem;
}

.action-buttons {
  display: flex;
  gap: 5px;
  align-items: center;
}

.btn-action {
  padding: 6px;
  border: none;
  border-radius: 6px;
  background: none;
  cursor: pointer;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-action.view {
  color: #3498db;
}

.btn-action.view:hover {
  background: #3498db;
  color: white;
}

.btn-action.more {
  color: #7f8c8d;
}

.btn-action.more:hover {
  background: #7f8c8d;
  color: white;
}

.dropdown-actions {
  position: relative;
}

.dropdown-actions .dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: white;
  min-width: 180px;
  box-shadow: 0 5px 25px rgba(0,0,0,0.15);
  border-radius: 8px;
  padding: 8px 0;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
  z-index: 100;
}

.dropdown-actions:hover .dropdown-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  font-size: 0.85rem;
  cursor: pointer;
  transition: background 0.3s ease;
}

.dropdown-item:hover {
  background: #f8f9fa;
}

.dropdown-item.danger {
  color: #e74c3c;
}

.dropdown-item.warning {
  color: #f39c12;
}

.dropdown-item.success {
  color: #27ae60;
}

.dropdown-divider {
  height: 1px;
  background: #eee;
  margin: 4px 0;
}

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 25px;
  border-top: 1px solid #eee;
}

.pagination-btn {
  padding: 8px 16px;
  border: 1px solid #ddd;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pagination-btn:hover:not(:disabled) {
  background: #3498db;
  color: white;
  border-color: #3498db;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-info {
  color: #7f8c8d;
  font-size: 0.9rem;
}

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
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 12px;
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: 0 10px 50px rgba(0,0,0,0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 25px;
  border-bottom: 1px solid #eee;
}

.modal-header h2 {
  margin: 0;
  color: #2c3e50;
}

.modal-close {
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #7f8c8d;
  padding: 0;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-close:hover {
  color: #e74c3c;
}

.modal-body {
  padding: 25px;
}

/* Icons */
.icon-search::before { content: "🔍"; }
.icon-export::before { content: "📤"; }
.icon-users::before { content: "👥"; }
.icon-eye::before { content: "👁️"; }
.icon-more::before { content: "⋯"; }
.icon-ban::before { content: "🚫"; }
.icon-unban::before { content: "✅"; }
.icon-freeze::before { content: "❄️"; }
.icon-unfreeze::before { content: "🔥"; }
.icon-warning::before { content: "⚠️"; }
.icon-delete::before { content: "🗑️"; }

/* Responsive Design */
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }
  
  .filters-row {
    flex-direction: column;
    align-items: stretch;
  }
  
  .search-box {
    min-width: auto;
  }
  
  .users-table {
    font-size: 0.8rem;
  }
  
  .user-info {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  
  .action-buttons {
    flex-direction: column;
    gap: 2px;
  }
  
  .modal-content {
    margin: 10px;
  }
}

@media (max-width: 480px) {
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .section-header {
    flex-direction: column;
    gap: 15px;
    align-items: flex-start;
  }
  
  .pagination {
    flex-direction: column;
    gap: 10px;
  }
}
</style>