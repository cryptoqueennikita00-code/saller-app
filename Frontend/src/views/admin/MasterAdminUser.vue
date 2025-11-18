<template>
  <div class="master-admin-users">
    <div class="admin-header">
      <div class="container">
        <h1>User Management</h1>
        <p>Manage all users and administrators</p>
      </div>
    </div>

    <div class="container">
      <!-- Stats Overview -->
      <div class="stats-section">
        <h2>Overview</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-info">
              <h3>Total Users</h3>
              <p class="stat-number">{{ stats.totalUsers || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🛡️</div>
            <div class="stat-info">
              <h3>Admins</h3>
              <p class="stat-number">{{ stats.totalAdmins || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🏪</div>
            <div class="stat-info">
              <h3>Vendors</h3>
              <p class="stat-number">{{ stats.totalVendors || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">❄️</div>
            <div class="stat-info">
              <h3>Frozen Accounts</h3>
              <p class="stat-number">{{ stats.frozenAccounts || 0 }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Filters and Search -->
      <div class="filters-section">
        <div class="search-filter">
          <input 
            type="text" 
            v-model="searchQuery" 
            placeholder="Search users by name, email, or phone..."
            class="search-input"
          >
          <select v-model="roleFilter" class="filter-select">
            <option value="">All Roles</option>
            <option value="customer">Customer</option>
            <option value="vendor">Vendor</option>
            <option value="admin">Admin</option>
            <option value="super_admin">Super Admin</option>
            <option value="master_admin">Master Admin</option>
          </select>
          <select v-model="statusFilter" class="filter-select">
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="frozen">Frozen</option>
          </select>
          <button @click="loadUsers" class="btn btn-primary">Search</button>
          <button @click="clearFilters" class="btn btn-secondary">Clear</button>
        </div>
      </div>

      <!-- Users Table -->
      <div class="users-section">
        <div class="section-header">
          <h2>Users List</h2>
          <div class="header-actions">
            <button @click="exportUsers" class="btn btn-secondary">Export CSV</button>
          </div>
        </div>

        <div v-if="loading" class="loading">Loading users...</div>
        
        <div v-else-if="users.length === 0" class="no-users">
          <p>No users found matching your criteria.</p>
        </div>

        <div v-else class="users-table-container">
          <div class="table-responsive">
            <table class="users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Balance</th>
                  <th>Joined</th>
                  <th>Warnings</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="user in users" :key="user._id">
                  <td class="user-info">
                    <div class="user-avatar">
                      {{ user.name.charAt(0).toUpperCase() }}
                    </div>
                    <div class="user-details">
                      <strong>{{ user.name }}</strong>
                      <div class="user-email">{{ user.email }}</div>
                      <div class="user-phone" v-if="user.phone">{{ user.phone }}</div>
                    </div>
                  </td>
                  <td>
                    <span class="user-role" :class="user.role">{{ user.role }}</span>
                  </td>
                  <td>
                    <span class="user-status" :class="getStatusClass(user)">
                      {{ getUserStatus(user) }}
                    </span>
                  </td>
                  <td>
                    <div class="user-balance">₦{{ (user.balance || 0).toLocaleString() }}</div>
                  </td>
                  <td>
                    <div class="user-joined">{{ formatDate(user.createdAt) }}</div>
                  </td>
                  <td>
                    <div class="user-warnings">
                      <span v-if="user.warnings && user.warnings.length > 0" 
                            class="warning-count" 
                            :class="{ 'has-warnings': user.warnings.length > 0 }">
                        {{ user.warnings.length }} warning(s)
                      </span>
                      <span v-else class="no-warnings">No warnings</span>
                    </div>
                  </td>
                  <td>
                    <div class="user-actions">
                      <button @click="viewUserDetails(user)" class="btn-action view" title="View Details">
                        👁️
                      </button>
                      <button @click="toggleFreezeUser(user)" class="btn-action freeze" :title="user.isFrozen ? 'Unfreeze' : 'Freeze'">
                        {{ user.isFrozen ? '🔥' : '❄️' }}
                      </button>
                      <button @click="addWarning(user)" class="btn-action warn" title="Add Warning">
                        ⚠️
                      </button>
                      <button v-if="user.role !== 'master_admin'" 
                              @click="deleteUser(user)" 
                              class="btn-action delete" 
                              title="Delete">
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <div class="pagination">
            <button @click="prevPage" :disabled="currentPage === 1" class="pagination-btn">
              Previous
            </button>
            <span class="pagination-info">
              Page {{ currentPage }} of {{ totalPages }}
            </span>
            <button @click="nextPage" :disabled="currentPage === totalPages" class="pagination-btn">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- User Details Modal -->
    <div v-if="selectedUser" class="modal-overlay">
      <div class="modal large-modal">
        <div class="modal-header">
          <h3>User Details - {{ selectedUser.name }}</h3>
          <button @click="selectedUser = null" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <div class="user-detail-grid">
            <div class="detail-section">
              <h4>Basic Information</h4>
              <div class="detail-item">
                <label>Name:</label>
                <span>{{ selectedUser.name }}</span>
              </div>
              <div class="detail-item">
                <label>Email:</label>
                <span>{{ selectedUser.email }}</span>
              </div>
              <div class="detail-item">
                <label>Phone:</label>
                <span>{{ selectedUser.phone || 'Not provided' }}</span>
              </div>
              <div class="detail-item">
                <label>Role:</label>
                <span class="user-role" :class="selectedUser.role">{{ selectedUser.role }}</span>
              </div>
            </div>

            <div class="detail-section">
              <h4>Account Status</h4>
              <div class="detail-item">
                <label>Status:</label>
                <span :class="getStatusClass(selectedUser)">{{ getUserStatus(selectedUser) }}</span>
              </div>
              <div class="detail-item">
                <label>Balance:</label>
                <span>₦{{ (selectedUser.balance || 0).toLocaleString() }}</span>
              </div>
              <div class="detail-item">
                <label>Joined:</label>
                <span>{{ formatDate(selectedUser.createdAt) }}</span>
              </div>
            </div>

            <div class="detail-section full-width" v-if="selectedUser.warnings && selectedUser.warnings.length > 0">
              <h4>Warnings ({{ selectedUser.warnings.length }})</h4>
              <div class="warnings-list">
                <div v-for="(warning, index) in selectedUser.warnings" :key="index" class="warning-item">
                  <div class="warning-message">{{ warning.message }}</div>
                  <div class="warning-meta">
                    Issued by: {{ warning.issuedBy?.name || 'System' }} • 
                    {{ formatDate(warning.issuedAt) }}
                  </div>
                </div>
              </div>
            </div>

            <div class="detail-section full-width" v-if="selectedUser.isFrozen">
              <h4>Freeze Information</h4>
              <div class="detail-item">
                <label>Frozen By:</label>
                <span>{{ selectedUser.frozenBy?.name || 'System' }}</span>
              </div>
              <div class="detail-item">
                <label>Frozen At:</label>
                <span>{{ formatDate(selectedUser.frozenAt) }}</span>
              </div>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="selectedUser = null" class="btn btn-secondary">Close</button>
          <button @click="toggleFreezeUser(selectedUser)" class="btn" :class="selectedUser.isFrozen ? 'btn-success' : 'btn-warning'">
            {{ selectedUser.isFrozen ? 'Unfreeze Account' : 'Freeze Account' }}
          </button>
          <button @click="addWarning(selectedUser)" class="btn btn-warning">Add Warning</button>
        </div>
      </div>
    </div>

    <!-- Add Warning Modal -->
    <div v-if="showWarningModal" class="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <h3>Add Warning to {{ warningUser?.name }}</h3>
          <button @click="closeWarningModal" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="submitWarning">
            <div class="form-group">
              <label>Warning Message</label>
              <textarea 
                v-model="warningMessage" 
                required 
                rows="4"
                placeholder="Enter warning message..."
                class="form-textarea"
              ></textarea>
            </div>
            <div class="form-actions">
              <button type="button" @click="closeWarningModal" class="btn btn-secondary">Cancel</button>
              <button type="submit" class="btn btn-warning">Add Warning</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue';
import axios from 'axios';

export default {
  name: 'MasterAdminUser',
  setup() {
    const users = ref([]);
    const stats = ref({});
    const loading = ref(false);
    const searchQuery = ref('');
    const roleFilter = ref('');
    const statusFilter = ref('');
    const currentPage = ref(1);
    const totalPages = ref(1);
    const selectedUser = ref(null);
    const showWarningModal = ref(false);
    const warningUser = ref(null);
    const warningMessage = ref('');

    const loadUsers = async () => {
      try {
        loading.value = true;
        const params = {
          page: currentPage.value,
          limit: 20,
          search: searchQuery.value,
          role: roleFilter.value,
          isActive: statusFilter.value === 'inactive' ? 'false' : 
                   statusFilter.value === 'active' ? 'true' : ''
        };

        const response = await axios.get('http://localhost:5000/api/master-admin/users', { params });
        users.value = response.data.data.users;
        totalPages.value = response.data.data.pagination.pages;
        
        // Calculate stats
        calculateStats(users.value);
      } catch (error) {
        console.error('Error loading users:', error);
        alert('Failed to load users');
      } finally {
        loading.value = false;
      }
    };

    const calculateStats = (userList) => {
      stats.value = {
        totalUsers: userList.length,
        totalAdmins: userList.filter(u => ['admin', 'super_admin', 'master_admin'].includes(u.role)).length,
        totalVendors: userList.filter(u => u.role === 'vendor').length,
        frozenAccounts: userList.filter(u => u.isFrozen).length
      };
    };

    const clearFilters = () => {
      searchQuery.value = '';
      roleFilter.value = '';
      statusFilter.value = '';
      currentPage.value = 1;
      loadUsers();
    };

    const getUserStatus = (user) => {
      if (user.isFrozen) return 'Frozen';
      return user.isActive ? 'Active' : 'Inactive';
    };

    const getStatusClass = (user) => {
      if (user.isFrozen) return 'frozen';
      return user.isActive ? 'active' : 'inactive';
    };

    const toggleFreezeUser = async (user) => {
      try {
        const newStatus = !user.isFrozen;
        const reason = newStatus ? 'Account frozen by administrator' : 'Account unfrozen';
        
        await axios.put(`http://localhost:5000/api/master-admin/users/${user._id}/freeze`, {
          isFrozen: newStatus,
          reason: newStatus ? reason : undefined
        });
        
        alert(`User ${newStatus ? 'frozen' : 'unfrozen'} successfully`);
        await loadUsers();
        if (selectedUser.value && selectedUser.value._id === user._id) {
          selectedUser.value.isFrozen = newStatus;
        }
      } catch (error) {
        alert('Failed to update user status');
      }
    };

    const addWarning = (user) => {
      warningUser.value = user;
      warningMessage.value = '';
      showWarningModal.value = true;
    };

    const closeWarningModal = () => {
      showWarningModal.value = false;
      warningUser.value = null;
      warningMessage.value = '';
    };

    const submitWarning = async () => {
      try {
        await axios.post(`http://localhost:5000/api/master-admin/users/${warningUser.value._id}/warnings`, {
          message: warningMessage.value
        });
        
        alert('Warning added successfully');
        closeWarningModal();
        await loadUsers();
      } catch (error) {
        alert('Failed to add warning');
      }
    };

    const deleteUser = async (user) => {
      if (confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
        try {
          await axios.delete(`http://localhost:5000/api/master-admin/users/${user._id}`);
          alert('User deleted successfully');
          await loadUsers();
        } catch (error) {
          alert('Failed to delete user');
        }
      }
    };

    const viewUserDetails = (user) => {
      selectedUser.value = user;
    };

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    };

    const exportUsers = () => {
      const headers = ['Name', 'Email', 'Role', 'Status', 'Balance', 'Joined'];
      const csvData = users.value.map(user => [
        user.name,
        user.email,
        user.role,
        getUserStatus(user),
        user.balance || 0,
        formatDate(user.createdAt)
      ]);
      
      const csvContent = [headers, ...csvData]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'users.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    };

    const nextPage = () => {
      if (currentPage.value < totalPages.value) {
        currentPage.value++;
        loadUsers();
      }
    };

    const prevPage = () => {
      if (currentPage.value > 1) {
        currentPage.value--;
        loadUsers();
      }
    };

    onMounted(() => {
      loadUsers();
    });

    return {
      users,
      stats,
      loading,
      searchQuery,
      roleFilter,
      statusFilter,
      currentPage,
      totalPages,
      selectedUser,
      showWarningModal,
      warningUser,
      warningMessage,
      loadUsers,
      clearFilters,
      getUserStatus,
      getStatusClass,
      toggleFreezeUser,
      addWarning,
      closeWarningModal,
      submitWarning,
      deleteUser,
      viewUserDetails,
      formatDate,
      exportUsers,
      nextPage,
      prevPage
    };
  }
}
</script>

<style scoped>
.master-admin-users {
  min-height: 100vh;
  background: #f8f9fa;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
}

.stat-icon {
  font-size: 2.5rem;
  opacity: 0.8;
}

.stat-info h3 {
  color: #7f8c8d;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-number {
  font-size: 1.8rem;
  font-weight: bold;
  color: #2c3e50;
  margin: 0;
}

.filters-section {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  margin-bottom: 2rem;
}

.search-filter {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 250px;
  padding: 0.75rem;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  font-size: 1rem;
}

.filter-select {
  padding: 0.75rem;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  font-size: 1rem;
  min-width: 150px;
}

.users-section {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.section-header h2 {
  color: #2c3e50;
  margin: 0;
}

.table-responsive {
  overflow-x: auto;
}

.users-table {
  width: 100%;
  border-collapse: collapse;
}

.users-table th,
.users-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
}

.users-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #2c3e50;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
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
  font-size: 1.2rem;
}

.user-details strong {
  color: #2c3e50;
  display: block;
  margin-bottom: 0.25rem;
}

.user-email {
  color: #7f8c8d;
  font-size: 0.8rem;
  margin-bottom: 0.25rem;
}

.user-phone {
  color: #95a5a6;
  font-size: 0.7rem;
}

.user-role {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.user-role.customer {
  background: #e3f2fd;
  color: #1976d2;
}

.user-role.vendor {
  background: #fff3e0;
  color: #f57c00;
}

.user-role.admin {
  background: #e8f5e8;
  color: #388e3c;
}

.user-role.super_admin,
.user-role.master_admin {
  background: #f3e5f5;
  color: #7b1fa2;
}

.user-status {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.user-status.active {
  background: #d4edda;
  color: #155724;
}

.user-status.inactive {
  background: #fff3cd;
  color: #856404;
}

.user-status.frozen {
  background: #f8d7da;
  color: #721c24;
}

.user-balance {
  font-weight: bold;
  color: #27ae60;
}

.user-joined {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.warning-count.has-warnings {
  color: #e74c3c;
  font-weight: bold;
  font-size: 0.8rem;
}

.no-warnings {
  color: #27ae60;
  font-size: 0.8rem;
}

.user-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-action {
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  transition: background-color 0.3s ease;
}

.btn-action.view:hover {
  background: #e3f2fd;
}

.btn-action.freeze:hover {
  background: #fff3e0;
}

.btn-action.warn:hover {
  background: #fff3cd;
}

.btn-action.delete:hover {
  background: #f8d7da;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid #f0f0f0;
}

.pagination-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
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

/* Modal enhancements */
.large-modal {
  max-width: 800px;
}

.user-detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.detail-section {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 8px;
}

.detail-section.full-width {
  grid-column: 1 / -1;
}

.detail-section h4 {
  color: #2c3e50;
  margin-bottom: 1rem;
  border-bottom: 2px solid #e1e8ed;
  padding-bottom: 0.5rem;
}

.detail-item {
  display: flex;
  justify-content: between;
  margin-bottom: 0.75rem;
}

.detail-item label {
  font-weight: 600;
  color: #2c3e50;
  min-width: 100px;
}

.detail-item span {
  color: #7f8c8d;
}

.warnings-list {
  max-height: 200px;
  overflow-y: auto;
}

.warning-item {
  background: white;
  padding: 1rem;
  border-radius: 6px;
  margin-bottom: 0.75rem;
  border-left: 4px solid #ffc107;
}

.warning-message {
  color: #856404;
  margin-bottom: 0.5rem;
}

.warning-meta {
  color: #95a5a6;
  font-size: 0.8rem;
}

.modal-footer {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  padding: 1.5rem;
  border-top: 1px solid #e0e0e0;
}

.btn-warning {
  background: #ffc107;
  color: #212529;
}

.btn-warning:hover {
  background: #e0a800;
}

@media (max-width: 768px) {
  .search-filter {
    flex-direction: column;
  }
  
  .search-input,
  .filter-select {
    min-width: auto;
    width: 100%;
  }
  
  .user-detail-grid {
    grid-template-columns: 1fr;
  }
  
  .user-actions {
    flex-direction: column;
  }
  
  .modal-footer {
    flex-direction: column;
  }
}
</style>