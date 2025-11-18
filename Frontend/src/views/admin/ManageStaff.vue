<template>
  <div class="manage-staff">
    <!-- Admin Verification -->
    <AdminVerification 
      v-if="showVerificationModal"
      @verified="handleAdminVerified"
      @cancel="handleVerificationCancel"
    />

    <!-- Main Content (Only shown after verification) -->
    <div v-if="isAdminVerified" class="verified-content">
      <div class="admin-header">
        <div class="container">
          <h1>Manage Staff</h1>
          <p>Create and manage admin/vendor accounts</p>
          <div class="verification-status">
            <span class="verified-badge">✅ Verified as: {{ verifiedAdmin?.name }}</span>
            <button @click="logoutAdmin" class="logout-admin-btn">
              Logout Admin
            </button>
          </div>
        </div>
      </div>

      <div class="container">
        <!-- Create Staff Form -->
        <div class="create-staff-section">
          <h2>Create New Staff Member</h2>
          <form @submit.prevent="createStaff" class="staff-form">
            <div class="form-row">
              <div class="form-group">
                <label>Full Name *</label>
                <input 
                  type="text" 
                  v-model="staffForm.name" 
                  required
                  placeholder="Enter full name"
                  :disabled="loading"
                >
              </div>
              <div class="form-group">
                <label>Email Address *</label>
                <input 
                  type="email" 
                  v-model="staffForm.email" 
                  required
                  placeholder="Enter email address"
                  :disabled="loading"
                >
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Password *</label>
                <input 
                  type="password" 
                  v-model="staffForm.password" 
                  required
                  placeholder="Set password"
                  :disabled="loading"
                >
              </div>
              <div class="form-group">
                <label>Phone Number</label>
                <input 
                  type="tel" 
                  v-model="staffForm.phone" 
                  placeholder="Enter phone number"
                  :disabled="loading"
                >
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label>Role *</label>
                <select v-model="staffForm.role" required :disabled="loading">
                  <option value="">Select Role</option>
                  <option value="admin">Admin</option>
                  <option value="vendor">Vendor</option>
                </select>
              </div>
              <div class="form-group">
                <label>Commission Rate (%)</label>
                <input 
                  type="number" 
                  v-model="staffForm.commissionRate" 
                  min="0" 
                  max="50"
                  placeholder="10"
                  :disabled="loading"
                >
              </div>
            </div>

            <button type="submit" class="create-btn" :disabled="loading">
              <span v-if="loading">Creating...</span>
              <span v-else>Create Staff Account</span>
            </button>
          </form>

          <div v-if="success" class="success-message">
            {{ success }}
          </div>
          <div v-if="error" class="error-message">
            {{ error }}
          </div>
        </div>

        <!-- Staff List -->
        <div class="staff-list-section">
          <h2>Staff Members</h2>
          
          <div class="search-filter">
            <input 
              type="text" 
              v-model="searchQuery" 
              placeholder="Search staff by name or email..."
              class="search-input"
            >
            <select v-model="roleFilter" class="filter-select">
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="vendor">Vendor</option>
            </select>
          </div>

          <div v-if="loadingStaff" class="loading">Loading staff members...</div>
          
          <div v-else-if="filteredStaff.length === 0" class="no-staff">
            <p>No staff members found.</p>
          </div>

          <div v-else class="staff-grid">
            <div class="staff-card" v-for="staff in filteredStaff" :key="staff.id">
              <div class="staff-avatar">
                {{ staff.name.charAt(0).toUpperCase() }}
              </div>
              <div class="staff-info">
                <h3>{{ staff.name }}</h3>
                <p class="staff-email">{{ staff.email }}</p>
                <div class="staff-meta">
                  <span class="staff-role" :class="staff.role">{{ staff.role }}</span>
                  <span class="staff-phone" v-if="staff.phone">{{ staff.phone }}</span>
                </div>
                <div class="staff-stats">
                  <span v-if="staff.commissionRate > 0">Commission: {{ staff.commissionRate }}%</span>
                  <span>Joined: {{ formatDate(staff.createdAt) }}</span>
                </div>
              </div>
              <div class="staff-actions">
                <button 
                  @click="toggleStaffStatus(staff)" 
                  class="status-btn"
                  :class="{ active: staff.isActive }"
                >
                  {{ staff.isActive ? 'Deactivate' : 'Activate' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Show loading message while checking verification -->
    <div v-if="!isAdminVerified && !showVerificationModal" class="loading-verification">
      <div class="loading-content">
        <div class="loading-spinner"></div>
        <p>Checking admin verification...</p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { adminService } from '../../services/adminService.js';
import AdminVerification from '../../components/AdminVerification.vue';

export default {
  name: 'ManageStaff',
  components: {
    AdminVerification
  },
  setup() {
    const staffForm = ref({
      name: '',
      email: '',
      password: '',
      phone: '',
      role: '',
      commissionRate: 10
    });
    
    const staffList = ref([]);
    const loading = ref(false);
    const loadingStaff = ref(false);
    const error = ref('');
    const success = ref('');
    const searchQuery = ref('');
    const roleFilter = ref('');
    const router = useRouter();

    // Admin verification state
    const isAdminVerified = ref(false);
    const verifiedAdmin = ref(null);
    const showVerificationModal = ref(false);
    const checkingVerification = ref(true);

    // Check if admin is already verified
    const checkAdminVerification = () => {
      console.log('🔍 Checking admin verification...');
      const verified = sessionStorage.getItem('adminVerified');
      const adminData = sessionStorage.getItem('verifiedAdmin');
      
      console.log('Session storage - adminVerified:', verified);
      console.log('Session storage - verifiedAdmin:', adminData);
      
      if (verified === 'true' && adminData) {
        console.log('✅ Admin already verified');
        isAdminVerified.value = true;
        verifiedAdmin.value = JSON.parse(adminData);
        showVerificationModal.value = false;
      } else {
        console.log('❌ Admin not verified, showing modal');
        isAdminVerified.value = false;
        showVerificationModal.value = true;
      }
      
      checkingVerification.value = false;
    };

    const handleAdminVerified = (adminData) => {
      console.log('🎉 Admin verification successful:', adminData);
      isAdminVerified.value = true;
      verifiedAdmin.value = adminData;
      showVerificationModal.value = false; // This is the key fix - hide the modal
      
      // Load staff list after successful verification
      loadStaffList();
      
      // Show success message
      success.value = `Welcome ${adminData.name}! You can now manage staff accounts.`;
      
      console.log('✅ Verification modal should be hidden now');
    };

    const handleVerificationCancel = () => {
      console.log('🚪 Admin verification cancelled');
      showVerificationModal.value = false;
      router.push('/admin/dashboard');
    };

    const logoutAdmin = () => {
      console.log('🔓 Logging out admin verification');
      sessionStorage.removeItem('adminVerified');
      sessionStorage.removeItem('verifiedAdmin');
      isAdminVerified.value = false;
      verifiedAdmin.value = null;
      showVerificationModal.value = true; // Show verification modal again
    };

    const loadStaffList = async () => {
      try {
        console.log('📋 Loading staff list...');
        loadingStaff.value = true;
        const response = await adminService.getStaffList();
        staffList.value = response.data || [];
        console.log('✅ Staff list loaded:', staffList.value.length, 'staff members');
      } catch (err) {
        console.error('❌ Failed to load staff list:', err);
        error.value = err.message || 'Failed to load staff list';
        staffList.value = [];
      } finally {
        loadingStaff.value = false;
      }
    };

    const createStaff = async () => {
      try {
        loading.value = true;
        error.value = '';
        success.value = '';

        await adminService.createStaff(staffForm.value);
        
        success.value = `Staff member created successfully as ${staffForm.value.role}`;
        
        // Reset form
        staffForm.value = {
          name: '',
          email: '',
          password: '',
          phone: '',
          role: '',
          commissionRate: 10
        };

        // Reload staff list
        await loadStaffList();

      } catch (err) {
        error.value = err.message || 'Failed to create staff member';
      } finally {
        loading.value = false;
      }
    };

    const toggleStaffStatus = async (staff) => {
      try {
        const newStatus = !staff.isActive;
        // You would call an API here to update staff status
        alert(`Staff ${newStatus ? 'activated' : 'deactivated'}. API integration needed.`);
      } catch (err) {
        error.value = 'Failed to update staff status';
      }
    };

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    };

    const filteredStaff = computed(() => {
      let filtered = staffList.value;

      if (searchQuery.value) {
        const query = searchQuery.value.toLowerCase();
        filtered = filtered.filter(staff => 
          staff.name.toLowerCase().includes(query) ||
          staff.email.toLowerCase().includes(query)
        );
      }

      if (roleFilter.value) {
        filtered = filtered.filter(staff => staff.role === roleFilter.value);
      }

      return filtered;
    });

    onMounted(() => {
      console.log('🚀 ManageStaff component mounted');
      checkAdminVerification();
    });

    return {
      staffForm,
      staffList: filteredStaff,
      loading,
      loadingStaff,
      error,
      success,
      searchQuery,
      roleFilter,
      isAdminVerified,
      verifiedAdmin,
      showVerificationModal,
      checkingVerification,
      createStaff,
      toggleStaffStatus,
      formatDate,
      handleAdminVerified,
      handleVerificationCancel,
      logoutAdmin
    };
  }
}
</script>

<style scoped>
.verified-content {
  min-height: 100vh;
  background: #f8f9fa;
}

.verification-status {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-top: 1rem;
  padding: 0.75rem 1rem;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  backdrop-filter: blur(10px);
}

.verified-badge {
  color: #27ae60;
  font-weight: 600;
  font-size: 0.9rem;
}

.logout-admin-btn {
  background: rgba(255, 255, 255, 0.2);
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.3);
  padding: 0.4rem 0.8rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.8rem;
  transition: all 0.3s ease;
}

.logout-admin-btn:hover {
  background: rgba(255, 255, 255, 0.3);
}

.loading-verification {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1999;
}

.loading-content {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.loading-spinner {
  width: 40px;
  height: 40px;
  border: 4px solid #f3f3f3;
  border-top: 4px solid #3498db;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 1rem;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.loading-content p {
  color: #2c3e50;
  font-weight: 500;
}

/* Rest of your existing styles remain the same */
.create-staff-section {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  margin-bottom: 30px;
}

.staff-form {
  max-width: 800px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group label {
  margin-bottom: 8px;
  font-weight: 500;
  color: #2c3e50;
}

.form-group input,
.form-group select {
  padding: 12px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  font-size: 1rem;
  transition: border-color 0.3s ease;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #3498db;
}

.create-btn {
  background: #27ae60;
  color: white;
  border: none;
  padding: 12px 30px;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.3s ease;
}

.create-btn:hover:not(:disabled) {
  background: #219a52;
}

.create-btn:disabled {
  background: #95a5a6;
  cursor: not-allowed;
}

.success-message {
  background: #d4edda;
  color: #155724;
  padding: 12px 15px;
  border-radius: 6px;
  margin-top: 15px;
  border: 1px solid #c3e6cb;
}

.error-message {
  background: #f8d7da;
  color: #721c24;
  padding: 12px 15px;
  border-radius: 6px;
  margin-top: 15px;
  border: 1px solid #f5c6cb;
}

.staff-list-section {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.search-filter {
  display: flex;
  gap: 15px;
  margin-bottom: 25px;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 250px;
  padding: 10px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  font-size: 1rem;
}

.filter-select {
  padding: 10px 15px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  font-size: 1rem;
  min-width: 150px;
}

.loading {
  text-align: center;
  padding: 40px;
  color: #7f8c8d;
  font-size: 1.1rem;
}

.no-staff {
  text-align: center;
  padding: 40px;
  color: #7f8c8d;
}

.staff-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.staff-card {
  display: flex;
  gap: 15px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #3498db;
  transition: transform 0.3s ease;
}

.staff-card:hover {
  transform: translateY(-2px);
}

.staff-avatar {
  width: 50px;
  height: 50px;
  background: #3498db;
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 1.2rem;
}

.staff-info {
  flex: 1;
}

.staff-info h3 {
  margin: 0 0 5px 0;
  color: #2c3e50;
}

.staff-email {
  margin: 0 0 10px 0;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.staff-meta {
  display: flex;
  gap: 10px;
  margin-bottom: 8px;
  flex-wrap: wrap;
}

.staff-role {
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.staff-role.admin {
  background: #3498db;
  color: white;
}

.staff-role.vendor {
  background: #27ae60;
  color: white;
}

.staff-phone {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.staff-stats {
  display: flex;
  gap: 15px;
  font-size: 0.8rem;
  color: #7f8c8d;
}

.staff-actions {
  display: flex;
  align-items: flex-start;
}

.status-btn {
  padding: 6px 12px;
  border: 1px solid #e74c3c;
  background: white;
  color: #e74c3c;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.3s ease;
}

.status-btn.active {
  background: #e74c3c;
  color: white;
}

.status-btn:hover {
  opacity: 0.8;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .staff-grid {
    grid-template-columns: 1fr;
  }
  
  .search-filter {
    flex-direction: column;
  }
  
  .search-input,
  .filter-select {
    min-width: auto;
  }
  
  .staff-card {
    flex-direction: column;
    text-align: center;
  }
  
  .staff-meta,
  .staff-stats {
    justify-content: center;
  }
}
</style>