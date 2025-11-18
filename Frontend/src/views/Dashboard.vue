<template>
  <div class="dashboard">
    <div class="container">
      <h1>Dashboard</h1>
      
      <!-- Super Admin/Master Admin Dashboard -->
      <div v-if="user?.role === 'super_admin' || user?.role === 'master_admin'" class="admin-section">
        <h2>Super Admin Panel</h2>
        
        <!-- Stats Grid -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">👥</div>
            <div class="stat-info">
              <h3>Total Admins</h3>
              <p class="stat-number">{{ stats.totalAdmins || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🏪</div>
            <div class="stat-info">
              <h3>Total Vendors</h3>
              <p class="stat-number">{{ stats.totalVendors || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">👤</div>
            <div class="stat-info">
              <h3>Total Customers</h3>
              <p class="stat-number">{{ stats.totalCustomers || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📦</div>
            <div class="stat-info">
              <h3>Total Products</h3>
              <p class="stat-number">{{ stats.totalProducts || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💰</div>
            <div class="stat-info">
              <h3>Total Revenue</h3>
              <p class="stat-number">₦{{ (stats.totalRevenue || 0).toLocaleString() }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💸</div>
            <div class="stat-info">
              <h3>Total Commission</h3>
              <p class="stat-number">₦{{ (stats.totalCommission || 0).toLocaleString() }}</p>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="dashboard-actions">
          <button @click="showCreateAdminModal = true" class="btn btn-success">Create Admin</button>
          <button @click="showCreateVendorModal = true" class="btn btn-primary">Create Vendor</button>
          <router-link to="/users-management" class="btn btn-secondary">Manage All Users</router-link>
        </div>

        <!-- Creation Statistics -->
        <div class="creation-stats" v-if="creationStats.length > 0">
          <h3>User Creation Statistics</h3>
          <div class="stats-table">
            <div class="stats-row header">
              <div>Created By</div>
              <div>Role</div>
              <div>Total Created</div>
              <div>Admins</div>
              <div>Vendors</div>
              <div>Active</div>
              <div>Banned</div>
            </div>
            <div class="stats-row" v-for="stat in creationStats" :key="stat._id?.createdBy">
              <div>{{ stat._id?.createdByName || 'System' }}</div>
              <div><span class="role-badge" :class="stat._id?.createdByRole">{{ stat._id?.createdByRole || 'system' }}</span></div>
              <div>{{ stat.totalCreated }}</div>
              <div>{{ stat.adminsCreated }}</div>
              <div>{{ stat.vendorsCreated }}</div>
              <div>{{ stat.activeUsers }}</div>
              <div>{{ stat.bannedUsers }}</div>
            </div>
          </div>
        </div>

        <!-- User Management Section -->
        <div class="user-management">
          <h3>User Management</h3>
          
          <!-- Tabs for Users/Admins -->
          <div class="tabs">
            <button 
              class="tab-button" 
              :class="{ active: activeTab === 'admins' }"
              @click="activeTab = 'admins'"
            >
              Admins ({{ admins.length }})
            </button>
            <button 
              class="tab-button" 
              :class="{ active: activeTab === 'vendors' }"
              @click="activeTab = 'vendors'"
            >
              Vendors ({{ vendors.length }})
            </button>
            <button 
              class="tab-button" 
              :class="{ active: activeTab === 'customers' }"
              @click="activeTab = 'customers'"
            >
              Customers ({{ customers.length }})
            </button>
          </div>

          <!-- Search and Filters -->
          <div class="filters">
            <input 
              type="text" 
              v-model="searchQuery" 
              placeholder="Search by name or email..." 
              class="search-input"
              @input="searchUsers"
            >
            <select v-model="statusFilter" @change="filterUsers" class="status-filter">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="banned">Banned</option>
              <option value="frozen">Frozen</option>
            </select>
          </div>

          <!-- Admins List -->
          <div v-if="activeTab === 'admins'" class="user-list">
            <div class="user-item" v-for="admin in filteredAdmins" :key="admin._id">
              <div class="user-info">
                <div class="user-avatar admin">
                  {{ admin.name?.charAt(0).toUpperCase() }}
                </div>
                <div class="user-details">
                  <h4>{{ admin.name }}</h4>
                  <p>{{ admin.email }}</p>
                  <div class="user-meta">
                    <span class="user-role admin">{{ admin.role }}</span>
                    <span class="commission-rate" v-if="admin.commissionRate">
                      Commission: {{ admin.commissionRate }}%
                    </span>
                    <span class="user-status" :class="getUserStatus(admin)">
                      {{ getUserStatusText(admin) }}
                    </span>
                  </div>
                  <div class="creator-info" v-if="admin.createdByName">
                    <small>Created by: {{ admin.createdByName }} ({{ admin.createdByRole }})</small>
                  </div>
                  <div v-if="admin.warnings && admin.warnings.length > 0" class="warnings">
                    <span class="warning-count">⚠️ {{ admin.warnings.length }} warning(s)</span>
                  </div>
                </div>
              </div>
              <div class="user-actions">
                <button 
                  v-if="!admin.isBanned && admin._id !== user._id" 
                  class="btn btn-warning btn-sm"
                  @click="banUser(admin._id)"
                  title="Ban User"
                >
                  🚫 Ban
                </button>
                <button 
                  v-if="admin.isBanned" 
                  class="btn btn-success btn-sm"
                  @click="unbanUser(admin._id)"
                  title="Unban User"
                >
                  ✅ Unban
                </button>
                <button 
                  v-if="!admin.isFrozen && admin._id !== user._id" 
                  class="btn btn-warning btn-sm"
                  @click="freezeUser(admin._id)"
                  title="Freeze Account"
                >
                  ❄️ Freeze
                </button>
                <button 
                  v-if="admin.isFrozen" 
                  class="btn btn-success btn-sm"
                  @click="unfreezeUser(admin._id)"
                  title="Unfreeze Account"
                >
                  🔥 Unfreeze
                </button>
                <button 
                  class="btn btn-info btn-sm"
                  @click="addWarning(admin._id)"
                  title="Add Warning"
                >
                  ⚠️ Warn
                </button>
                <button 
                  v-if="admin._id !== user._id"
                  class="btn btn-danger btn-sm"
                  @click="deleteUser(admin._id)"
                  title="Delete User"
                >
                  🗑️ Delete
                </button>
                <span v-else class="current-user">You</span>
              </div>
            </div>
          </div>

          <!-- Vendors List -->
          <div v-if="activeTab === 'vendors'" class="user-list">
            <div class="user-item" v-for="vendor in filteredVendors" :key="vendor._id">
              <div class="user-info">
                <div class="user-avatar vendor">
                  {{ vendor.name?.charAt(0).toUpperCase() }}
                </div>
                <div class="user-details">
                  <h4>{{ vendor.name }}</h4>
                  <p>{{ vendor.email }}</p>
                  <div class="user-meta">
                    <span class="user-role vendor">{{ vendor.role }}</span>
                    <span class="user-status" :class="getUserStatus(vendor)">
                      {{ getUserStatusText(vendor) }}
                    </span>
                  </div>
                  <div class="creator-info" v-if="vendor.createdByName">
                    <small>Created by: {{ vendor.createdByName }} ({{ vendor.createdByRole }})</small>
                  </div>
                  <div class="business-info" v-if="vendor.vendorInfo?.businessName">
                    <small>Business: {{ vendor.vendorInfo.businessName }}</small>
                  </div>
                  <div v-if="vendor.warnings && vendor.warnings.length > 0" class="warnings">
                    <span class="warning-count">⚠️ {{ vendor.warnings.length }} warning(s)</span>
                  </div>
                </div>
              </div>
              <div class="user-actions">
                <button 
                  v-if="!vendor.isBanned" 
                  class="btn btn-warning btn-sm"
                  @click="banUser(vendor._id)"
                  title="Ban Vendor"
                >
                  🚫 Ban
                </button>
                <button 
                  v-if="vendor.isBanned" 
                  class="btn btn-success btn-sm"
                  @click="unbanUser(vendor._id)"
                  title="Unban Vendor"
                >
                  ✅ Unban
                </button>
                <button 
                  v-if="!vendor.isFrozen" 
                  class="btn btn-warning btn-sm"
                  @click="freezeUser(vendor._id)"
                  title="Freeze Account"
                >
                  ❄️ Freeze
                </button>
                <button 
                  v-if="vendor.isFrozen" 
                  class="btn btn-success btn-sm"
                  @click="unfreezeUser(vendor._id)"
                  title="Unfreeze Account"
                >
                  🔥 Unfreeze
                </button>
                <button 
                  class="btn btn-info btn-sm"
                  @click="addWarning(vendor._id)"
                  title="Add Warning"
                >
                  ⚠️ Warn
                </button>
                <button 
                  class="btn btn-danger btn-sm"
                  @click="deleteUser(vendor._id)"
                  title="Delete Vendor"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
          </div>

          <!-- Customers List -->
          <div v-if="activeTab === 'customers'" class="user-list">
            <div class="user-item" v-for="customer in filteredCustomers" :key="customer._id">
              <div class="user-info">
                <div class="user-avatar customer">
                  {{ customer.name?.charAt(0).toUpperCase() }}
                </div>
                <div class="user-details">
                  <h4>{{ customer.name }}</h4>
                  <p>{{ customer.email }}</p>
                  <div class="user-meta">
                    <span class="user-role customer">{{ customer.role }}</span>
                    <span class="user-status" :class="getUserStatus(customer)">
                      {{ getUserStatusText(customer) }}
                    </span>
                  </div>
                  <div v-if="customer.warnings && customer.warnings.length > 0" class="warnings">
                    <span class="warning-count">⚠️ {{ customer.warnings.length }} warning(s)</span>
                  </div>
                </div>
              </div>
              <div class="user-actions">
                <button 
                  v-if="!customer.isBanned" 
                  class="btn btn-warning btn-sm"
                  @click="banUser(customer._id)"
                  title="Ban Customer"
                >
                  🚫 Ban
                </button>
                <button 
                  v-if="customer.isBanned" 
                  class="btn btn-success btn-sm"
                  @click="unbanUser(customer._id)"
                  title="Unban Customer"
                >
                  ✅ Unban
                </button>
                <button 
                  v-if="!customer.isFrozen" 
                  class="btn btn-warning btn-sm"
                  @click="freezeUser(customer._id)"
                  title="Freeze Account"
                >
                  ❄️ Freeze
                </button>
                <button 
                  v-if="customer.isFrozen" 
                  class="btn btn-success btn-sm"
                  @click="unfreezeUser(customer._id)"
                  title="Unfreeze Account"
                >
                  🔥 Unfreeze
                </button>
                <button 
                  class="btn btn-info btn-sm"
                  @click="addWarning(customer._id)"
                  title="Add Warning"
                >
                  ⚠️ Warn
                </button>
                <button 
                  class="btn btn-danger btn-sm"
                  @click="deleteUser(customer._id)"
                  title="Delete Customer"
                >
                  🗑️ Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Admin Dashboard -->
      <div v-else-if="user?.role === 'admin'" class="admin-section">
        <h2>Admin Panel</h2>
        
        <!-- Stats Grid -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">🏪</div>
            <div class="stat-info">
              <h3>My Vendors</h3>
              <p class="stat-number">{{ stats.totalVendors || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📦</div>
            <div class="stat-info">
              <h3>Vendor Products</h3>
              <p class="stat-number">{{ stats.totalProducts || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🛒</div>
            <div class="stat-info">
              <h3>Total Orders</h3>
              <p class="stat-number">{{ stats.totalOrders || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💰</div>
            <div class="stat-info">
              <h3>Total Revenue</h3>
              <p class="stat-number">₦{{ (stats.totalRevenue || 0).toLocaleString() }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💸</div>
            <div class="stat-info">
              <h3>Total Commission</h3>
              <p class="stat-number">₦{{ (stats.totalCommission || 0).toLocaleString() }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📊</div>
            <div class="stat-info">
              <h3>Pending Orders</h3>
              <p class="stat-number">{{ stats.pendingOrders || 0 }}</p>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="dashboard-actions">
          <button @click="showCreateVendorModal = true" class="btn btn-primary">Create Vendor</button>
          <router-link to="/my-vendors" class="btn btn-secondary">Manage My Vendors</router-link>
          <router-link to="/products" class="btn btn-secondary">Browse Products</router-link>
        </div>

        <!-- My Vendors Stats -->
        <div class="my-stats">
          <h3>My Vendor Statistics</h3>
          <div class="stats-cards">
            <div class="mini-stat-card">
              <div class="mini-stat-icon">✅</div>
              <div class="mini-stat-info">
                <h4>Active Vendors</h4>
                <p>{{ myStats.activeUsers || 0 }}</p>
              </div>
            </div>
            <div class="mini-stat-card">
              <div class="mini-stat-icon">🚫</div>
              <div class="mini-stat-info">
                <h4>Banned Vendors</h4>
                <p>{{ myStats.bannedUsers || 0 }}</p>
              </div>
            </div>
            <div class="mini-stat-card">
              <div class="mini-stat-icon">❄️</div>
              <div class="mini-stat-info">
                <h4>Frozen Vendors</h4>
                <p>{{ myStats.frozenUsers || 0 }}</p>
              </div>
            </div>
            <div class="mini-stat-card">
              <div class="mini-stat-icon">📊</div>
              <div class="mini-stat-info">
                <h4>Total Vendors</h4>
                <p>{{ myStats.totalVendors || 0 }}</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Recent My Vendors -->
        <div class="recent-vendors">
          <h3>Recently Created Vendors</h3>
          <div class="vendors-list">
            <div class="vendor-item" v-for="vendor in recentVendors" :key="vendor._id">
              <div class="vendor-avatar">
                {{ vendor.name?.charAt(0).toUpperCase() }}
              </div>
              <div class="vendor-details">
                <h4>{{ vendor.name }}</h4>
                <p>{{ vendor.email }}</p>
                <div class="vendor-meta">
                  <span class="business-name" v-if="vendor.vendorInfo?.businessName">
                    {{ vendor.vendorInfo.businessName }}
                  </span>
                  <span class="status" :class="getUserStatus(vendor)">
                    {{ getUserStatusText(vendor) }}
                  </span>
                </div>
              </div>
              <div class="vendor-actions">
                <button 
                  v-if="!vendor.isBanned" 
                  class="btn btn-warning btn-sm"
                  @click="banUser(vendor._id)"
                >
                  Ban
                </button>
                <button 
                  v-else
                  class="btn btn-success btn-sm"
                  @click="unbanUser(vendor._id)"
                >
                  Unban
                </button>
              </div>
            </div>
            <div v-if="recentVendors.length === 0" class="no-vendors">
              <p>No vendors created yet. Create your first vendor to get started!</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Vendor Dashboard -->
      <div v-else-if="user?.role === 'vendor'" class="vendor-section">
        <h2>Vendor Panel</h2>
        
        <!-- Stats Grid -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">📦</div>
            <div class="stat-info">
              <h3>My Products</h3>
              <p class="stat-number">{{ stats.totalProducts || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">🛒</div>
            <div class="stat-info">
              <h3>Total Orders</h3>
              <p class="stat-number">{{ stats.totalOrders || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💰</div>
            <div class="stat-info">
              <h3>Total Earnings</h3>
              <p class="stat-number">₦{{ (stats.totalEarnings || 0).toLocaleString() }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💵</div>
            <div class="stat-info">
              <h3>Current Balance</h3>
              <p class="stat-number">₦{{ (balance || 0).toLocaleString() }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">⏳</div>
            <div class="stat-info">
              <h3>Pending Orders</h3>
              <p class="stat-number">{{ stats.pendingOrders || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">✅</div>
            <div class="stat-info">
              <h3>Delivered Orders</h3>
              <p class="stat-number">{{ stats.deliveredOrders || 0 }}</p>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="dashboard-actions">
          <router-link to="/manage-products" class="btn btn-primary">Manage Products</router-link>
          <router-link to="/products" class="btn btn-secondary">Browse Products</router-link>
          <router-link to="/orders" class="btn btn-secondary">View Orders</router-link>
        </div>

        <!-- Recent Activity -->
        <div class="recent-activity">
          <h3>Recent Activity</h3>
          <div class="activity-list">
            <div class="activity-item" v-if="stats.totalOrders > 0">
              <span class="activity-icon">🛒</span>
              <span class="activity-text">You have {{ stats.totalOrders }} total orders</span>
            </div>
            <div class="activity-item" v-if="stats.totalProducts > 0">
              <span class="activity-icon">📦</span>
              <span class="activity-text">You have {{ stats.totalProducts }} products listed</span>
            </div>
            <div class="activity-item" v-if="stats.totalEarnings > 0">
              <span class="activity-icon">💰</span>
              <span class="activity-text">Total earnings: ₦{{ (stats.totalEarnings || 0).toLocaleString() }}</span>
            </div>
            <div class="activity-item" v-if="stats.pendingOrders > 0">
              <span class="activity-icon">⏳</span>
              <span class="activity-text">{{ stats.pendingOrders }} orders pending</span>
            </div>
            <div class="activity-item" v-if="stats.totalProducts === 0">
              <span class="activity-icon">ℹ️</span>
              <span class="activity-text">Get started by adding your first product</span>
            </div>
          </div>
        </div>

        <!-- Recent Orders -->
        <div class="recent-orders" v-if="stats.recentOrders && stats.recentOrders.length > 0">
          <h3>Recent Orders</h3>
          <div class="orders-list">
            <div class="order-item" v-for="order in stats.recentOrders" :key="order._id">
              <div class="order-info">
                <h4>Order #{{ order.orderNumber }}</h4>
                <p>Customer: {{ order.customer?.name }}</p>
                <p>Total: ₦{{ order.totalAmount?.toLocaleString() }}</p>
                <span class="order-status" :class="order.status">{{ order.status }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Customer Dashboard -->
      <div v-else class="customer-section">
        <h2>Welcome, {{ user?.name }}!</h2>
        <p>You are logged in as a customer. Start shopping now!</p>
        
        <!-- Customer Stats -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">🛒</div>
            <div class="stat-info">
              <h3>My Orders</h3>
              <p class="stat-number">{{ customerStats.totalOrders || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">❤️</div>
            <div class="stat-info">
              <h3>Wishlist</h3>
              <p class="stat-number">{{ customerStats.wishlistItems || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💰</div>
            <div class="stat-info">
              <h3>Total Spent</h3>
              <p class="stat-number">₦{{ (customerStats.totalSpent || 0).toLocaleString() }}</p>
            </div>
          </div>
        </div>

        <!-- Quick Actions -->
        <div class="dashboard-actions">
          <router-link to="/products" class="btn btn-primary">Browse Products</router-link>
          <router-link to="/cart" class="btn btn-secondary">View Cart</router-link>
          <router-link to="/orders" class="btn btn-secondary">My Orders</router-link>
        </div>

        <!-- Featured Products -->
        <div class="featured-products" v-if="featuredProducts.length > 0">
          <h3>Recommended For You</h3>
          <div class="products-preview">
            <div class="product-preview" v-for="product in featuredProducts" :key="product._id">
              <div class="preview-image">
                <img 
                  v-if="product.images && product.images.length > 0" 
                  :src="getImageUrl(product.images[0])" 
                  :alt="product.name"
                  @error="handleImageError"
                >
                <div v-else class="no-image">No Image</div>
              </div>
              <div class="preview-info">
                <h4>{{ product.name }}</h4>
                <p class="preview-price">₦{{ (product.price || 0).toLocaleString() }}</p>
                <button 
                  @click="viewProduct(product)" 
                  class="btn btn-primary btn-sm"
                  style="margin-top: 0.5rem;"
                >
                  View Details
                </button>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="featured-products">
          <h3>Recommended For You</h3>
          <p>No featured products available at the moment.</p>
        </div>
      </div>
    </div>

    <!-- Create Admin Modal -->
    <div v-if="showCreateAdminModal" class="modal-overlay">
      <div class="modal">
        <h3>Create New Admin</h3>
        <form @submit.prevent="createAdmin">
          <div class="form-group">
            <label>Name:</label>
            <input type="text" v-model="adminForm.name" required>
          </div>
          <div class="form-group">
            <label>Email:</label>
            <input type="email" v-model="adminForm.email" required>
          </div>
          <div class="form-group">
            <label>Password:</label>
            <input type="password" v-model="adminForm.password" required>
          </div>
          <div class="form-group">
            <label>Phone:</label>
            <input type="text" v-model="adminForm.phone">
          </div>
          <div class="form-group">
            <label>Commission Rate (%):</label>
            <input type="number" v-model="adminForm.commissionRate" min="1" max="50" required>
          </div>
          <div class="modal-actions">
            <button type="button" @click="showCreateAdminModal = false" class="btn btn-secondary">Cancel</button>
            <button type="submit" class="btn btn-success">Create Admin</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Create Vendor Modal -->
    <div v-if="showCreateVendorModal" class="modal-overlay">
      <div class="modal">
        <h3>Create New Vendor</h3>
        <form @submit.prevent="createVendor">
          <div class="form-row">
            <div class="form-group">
              <label>Name:</label>
              <input type="text" v-model="vendorForm.name" required>
            </div>
            <div class="form-group">
              <label>Email:</label>
              <input type="email" v-model="vendorForm.email" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Password:</label>
              <input type="password" v-model="vendorForm.password" required>
            </div>
            <div class="form-group">
              <label>Phone:</label>
              <input type="text" v-model="vendorForm.phone">
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label>Business Name:</label>
              <input type="text" v-model="vendorForm.businessName" required>
            </div>
            <div class="form-group">
              <label>Business Type:</label>
              <input type="text" v-model="vendorForm.businessType" required>
            </div>
          </div>
          <div class="form-group">
            <label>Business Address:</label>
            <textarea v-model="vendorForm.address" rows="3"></textarea>
          </div>
          <div class="modal-actions">
            <button type="button" @click="showCreateVendorModal = false" class="btn btn-secondary">Cancel</button>
            <button type="submit" class="btn btn-success">Create Vendor</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Warning Modal -->
    <div v-if="showWarningModal" class="modal-overlay">
      <div class="modal">
        <h3>Add Warning</h3>
        <form @submit.prevent="submitWarning">
          <div class="form-group">
            <label>Warning Message:</label>
            <textarea v-model="warningForm.message" required rows="4"></textarea>
          </div>
          <div class="form-group">
            <label>Severity:</label>
            <select v-model="warningForm.severity" required>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div class="modal-actions">
            <button type="button" @click="showWarningModal = false" class="btn btn-secondary">Cancel</button>
            <button type="submit" class="btn btn-warning">Add Warning</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'Dashboard',
  setup() {
    const router = useRouter();
    const user = ref(JSON.parse(localStorage.getItem('user') || '{}'));
    const stats = ref({});
    const balance = ref(0);
    const customerStats = ref({});
    const featuredProducts = ref([]);
    const admins = ref([]);
    const vendors = ref([]);
    const customers = ref([]);
    const recentVendors = ref([]);
    const myStats = ref({});
    const creationStats = ref([]);
    const activeTab = ref('admins');
    const searchQuery = ref('');
    const statusFilter = ref('');
    const showCreateAdminModal = ref(false);
    const showCreateVendorModal = ref(false);
    const showWarningModal = ref(false);
    const selectedUserId = ref(null);
    
    const adminForm = ref({
      name: '',
      email: '',
      password: '',
      phone: '',
      commissionRate: 10
    });

    const vendorForm = ref({
      name: '',
      email: '',
      password: '',
      phone: '',
      businessName: '',
      businessType: '',
      address: ''
    });

    const warningForm = ref({
      message: '',
      severity: 'medium'
    });

    // Image handling methods
    const getImageUrl = (imagePath) => {
      if (!imagePath) return '/placeholder-image.jpg';
      return `http://localhost:5000/uploads/${imagePath}`;
    };

    const handleImageError = (event) => {
      event.target.src = '/placeholder-image.jpg';
    };

    const viewProduct = (product) => {
      if (product && product._id) {
        router.push(`/product/${product._id}`);
      }
    };

    // Fixed loadFeaturedProducts function
    const loadFeaturedProducts = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/products');
        
        console.log('Featured products response:', response.data);
        
        let products = [];
        
        if (Array.isArray(response.data)) {
          products = response.data;
        } else if (response.data.data && Array.isArray(response.data.data)) {
          products = response.data.data;
        } else if (response.data.products && Array.isArray(response.data.products)) {
          products = response.data.products;
        } else {
          console.error('Unexpected response format for products:', response.data);
          featuredProducts.value = [];
          return;
        }
        
        featuredProducts.value = products.slice(0, 3);
        
      } catch (error) {
        console.error('Error loading featured products:', error);
        featuredProducts.value = [];
      }
    };

    // Computed properties for filtered users
    const filteredAdmins = computed(() => {
      return filterUsersByRole(admins.value);
    });

    const filteredVendors = computed(() => {
      return filterUsersByRole(vendors.value);
    });

    const filteredCustomers = computed(() => {
      return filterUsersByRole(customers.value);
    });

    const filterUsersByRole = (users) => {
      return users.filter(user => {
        const matchesSearch = user.name?.toLowerCase().includes(searchQuery.value.toLowerCase()) ||
                            user.email?.toLowerCase().includes(searchQuery.value.toLowerCase());
        
        let matchesStatus = true;
        if (statusFilter.value) {
          if (statusFilter.value === 'active') {
            matchesStatus = !user.isBanned && !user.isFrozen && user.isActive;
          } else if (statusFilter.value === 'inactive') {
            matchesStatus = !user.isActive;
          } else if (statusFilter.value === 'banned') {
            matchesStatus = user.isBanned;
          } else if (statusFilter.value === 'frozen') {
            matchesStatus = user.isFrozen;
          }
        }
        
        return matchesSearch && matchesStatus;
      });
    };

    const loadDashboard = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${token}` }
        });
        stats.value = response.data.data.stats;
      } catch (error) {
        console.error('Error loading dashboard:', error);
      }
    };

    const loadUsers = async () => {
      try {
        const token = localStorage.getItem('token');
        
        // Load all users and filter by role on frontend
        const response = await axios.get('http://localhost:5000/api/admin/all-users', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        const allUsers = response.data.data.users;
        admins.value = allUsers.filter(u => u.role === 'admin' || u.role === 'super_admin');
        vendors.value = allUsers.filter(u => u.role === 'vendor');
        customers.value = allUsers.filter(u => u.role === 'customer');
        
      } catch (error) {
        console.error('Error loading users:', error);
      }
    };

    const loadMyUsers = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/admin/my-users', {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        myStats.value = response.data.data.stats;
        recentVendors.value = response.data.data.users.slice(0, 5); // Get recent 5 vendors
        
      } catch (error) {
        console.error('Error loading my users:', error);
      }
    };

    const loadCreationStats = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/admin/creation-stats', {
          headers: { Authorization: `Bearer ${token}` }
        });
        creationStats.value = response.data.data.stats;
      } catch (error) {
        console.error('Error loading creation stats:', error);
      }
    };

    const createAdmin = async () => {
      try {
        const token = localStorage.getItem('token');
        await axios.post('http://localhost:5000/api/admin/create-admin', adminForm.value, {
          headers: { Authorization: `Bearer ${token}` }
        });
        adminForm.value = { name: '', email: '', password: '', phone: '', commissionRate: 10 };
        showCreateAdminModal.value = false;
        alert('Admin created successfully!');
        loadDashboard();
        loadUsers();
        loadCreationStats();
      } catch (error) {
        alert(error.response?.data?.message || 'Error creating admin');
      }
    };

    const createVendor = async () => {
      try {
        const token = localStorage.getItem('token');
        await axios.post('http://localhost:5000/api/admin/create-vendor', vendorForm.value, {
          headers: { Authorization: `Bearer ${token}` }
        });
        vendorForm.value = { name: '', email: '', password: '', phone: '', businessName: '', businessType: '', address: '' };
        showCreateVendorModal.value = false;
        alert('Vendor created successfully!');
        loadDashboard();
        if (user.value.role === 'admin') {
          loadMyUsers();
        }
        if (user.value.role === 'super_admin' || user.value.role === 'master_admin') {
          loadUsers();
          loadCreationStats();
        }
      } catch (error) {
        alert(error.response?.data?.message || 'Error creating vendor');
      }
    };

    const banUser = async (userId) => {
      if (!confirm('Are you sure you want to ban this user?')) return;
      
      try {
        const token = localStorage.getItem('token');
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/ban`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('User banned successfully!');
        loadUsers();
        if (user.value.role === 'admin') {
          loadMyUsers();
        }
      } catch (error) {
        alert(error.response?.data?.message || 'Error banning user');
      }
    };

    const unbanUser = async (userId) => {
      try {
        const token = localStorage.getItem('token');
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/unban`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('User unbanned successfully!');
        loadUsers();
        if (user.value.role === 'admin') {
          loadMyUsers();
        }
      } catch (error) {
        alert(error.response?.data?.message || 'Error unbanning user');
      }
    };

    const freezeUser = async (userId) => {
      if (!confirm('Are you sure you want to freeze this user account?')) return;
      
      try {
        const token = localStorage.getItem('token');
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/freeze`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('User account frozen successfully!');
        loadUsers();
        if (user.value.role === 'admin') {
          loadMyUsers();
        }
      } catch (error) {
        alert(error.response?.data?.message || 'Error freezing user account');
      }
    };

    const unfreezeUser = async (userId) => {
      try {
        const token = localStorage.getItem('token');
        await axios.put(`http://localhost:5000/api/admin/users/${userId}/unfreeze`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('User account unfrozen successfully!');
        loadUsers();
        if (user.value.role === 'admin') {
          loadMyUsers();
        }
      } catch (error) {
        alert(error.response?.data?.message || 'Error unfreezing user account');
      }
    };

    const deleteUser = async (userId) => {
      if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;
      
      try {
        const token = localStorage.getItem('token');
        await axios.delete(`http://localhost:5000/api/admin/users/${userId}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        alert('User deleted successfully!');
        loadUsers();
        loadDashboard();
        if (user.value.role === 'admin') {
          loadMyUsers();
        }
      } catch (error) {
        alert(error.response?.data?.message || 'Error deleting user');
      }
    };

    const addWarning = (userId) => {
      selectedUserId.value = userId;
      warningForm.value = { message: '', severity: 'medium' };
      showWarningModal.value = true;
    };

    const submitWarning = async () => {
      try {
        const token = localStorage.getItem('token');
        await axios.post(`http://localhost:5000/api/admin/users/${selectedUserId.value}/warning`, 
          warningForm.value,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        alert('Warning added successfully!');
        showWarningModal.value = false;
        loadUsers();
        if (user.value.role === 'admin') {
          loadMyUsers();
        }
      } catch (error) {
        alert(error.response?.data?.message || 'Error adding warning');
      }
    };

    const getUserStatus = (user) => {
      if (user.isBanned) return 'banned';
      if (user.isFrozen) return 'frozen';
      if (!user.isActive) return 'inactive';
      return 'active';
    };

    const getUserStatusText = (user) => {
      if (user.isBanned) return 'Banned';
      if (user.isFrozen) return 'Frozen';
      if (!user.isActive) return 'Inactive';
      return 'Active';
    };

    const searchUsers = () => {
      // Search is handled by computed properties
    };

    const filterUsers = () => {
      // Filtering is handled by computed properties
    };

    const loadBalance = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('http://localhost:5000/api/payments/balance', {
          headers: { Authorization: `Bearer ${token}` }
        });
        balance.value = response.data.balance;
      } catch (error) {
        console.error('Error loading balance:', error);
      }
    };

    const loadCustomerStats = async () => {
      try {
        // Mock customer stats - you can replace with actual API calls
        customerStats.value = {
          totalOrders: 3,
          wishlistItems: 5,
          totalSpent: 450
        };
      } catch (error) {
        console.error('Error loading customer stats:', error);
      }
    };

    onMounted(() => {
      loadDashboard();
      
      if (user.value.role === 'super_admin' || user.value.role === 'master_admin') {
        loadUsers();
        loadCreationStats();
      } else if (user.value.role === 'admin') {
        loadMyUsers();
      } else if (user.value.role === 'vendor') {
        loadBalance();
      } else if (user.value.role === 'customer') {
        loadCustomerStats();
        loadFeaturedProducts();
      }
    });

    return {
      user,
      stats,
      balance,
      customerStats,
      featuredProducts,
      admins,
      vendors,
      customers,
      recentVendors,
      myStats,
      creationStats,
      activeTab,
      searchQuery,
      statusFilter,
      showCreateAdminModal,
      showCreateVendorModal,
      showWarningModal,
      adminForm,
      vendorForm,
      warningForm,
      filteredAdmins,
      filteredVendors,
      filteredCustomers,
      getImageUrl,
      handleImageError,
      viewProduct,
      createAdmin,
      createVendor,
      banUser,
      unbanUser,
      freezeUser,
      unfreezeUser,
      deleteUser,
      addWarning,
      submitWarning,
      getUserStatus,
      getUserStatusText,
      searchUsers,
      filterUsers
    };
  }
}
</script>

<style scoped>
.dashboard {
  padding: 2rem 0;
  min-height: 80vh;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
  margin: 2rem 0;
}

.stat-card {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: transform 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
}

.stat-icon {
  font-size: 2.5rem;
}

.stat-info h3 {
  color: #7f8c8d;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-number {
  font-size: 1.5rem;
  font-weight: bold;
  color: #2c3e50;
  margin: 0;
}

.dashboard-actions {
  display: flex;
  gap: 1rem;
  margin: 2rem 0;
  flex-wrap: wrap;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-weight: 500;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  transition: background-color 0.3s ease;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover {
  background: #2980b9;
}

.btn-success {
  background: #27ae60;
  color: white;
}

.btn-success:hover {
  background: #219a52;
}

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background: #7f8c8d;
}

.btn-warning {
  background: #f39c12;
  color: white;
}

.btn-warning:hover {
  background: #e67e22;
}

.btn-danger {
  background: #e74c3c;
  color: white;
}

.btn-danger:hover {
  background: #c0392b;
}

.btn-info {
  background: #3498db;
  color: white;
}

.btn-info:hover {
  background: #2980b9;
}

.btn-sm {
  padding: 0.4rem 0.75rem;
  font-size: 0.8rem;
  white-space: nowrap;
}

.creation-stats {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin: 2rem 0;
}

.creation-stats h3 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.stats-table {
  width: 100%;
  border-collapse: collapse;
}

.stats-row {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr 1fr 1fr 1fr 1fr;
  gap: 1rem;
  padding: 1rem;
  border-bottom: 1px solid #e0e0e0;
}

.stats-row.header {
  font-weight: bold;
  background: #f8f9fa;
  border-radius: 5px;
}

.role-badge {
  padding: 0.25rem 0.5rem;
  border-radius: 15px;
  font-size: 0.8rem;
  font-weight: 500;
}

.role-badge.super_admin, .role-badge.master_admin {
  background: #9b59b6;
  color: white;
}

.role-badge.admin {
  background: #e74c3c;
  color: white;
}

.my-stats {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin: 2rem 0;
}

.my-stats h3 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.stats-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
}

.mini-stat-card {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 8px;
  display: flex;
  align-items: center;
  gap: 1rem;
}

.mini-stat-icon {
  font-size: 2rem;
}

.mini-stat-info h4 {
  margin: 0 0 0.5rem 0;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.mini-stat-info p {
  margin: 0;
  font-size: 1.5rem;
  font-weight: bold;
  color: #2c3e50;
}

.recent-vendors {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin: 2rem 0;
}

.recent-vendors h3 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.vendors-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.vendor-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
}

.vendor-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #f39c12;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.vendor-details {
  flex: 1;
}

.vendor-details h4 {
  margin: 0 0 0.25rem 0;
  color: #2c3e50;
}

.vendor-details p {
  margin: 0 0 0.5rem 0;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.vendor-meta {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.business-name {
  background: #3498db;
  color: white;
  padding: 0.25rem 0.5rem;
  border-radius: 15px;
  font-size: 0.8rem;
}

.status {
  padding: 0.25rem 0.5rem;
  border-radius: 15px;
  font-size: 0.8rem;
  font-weight: 500;
}

.status.active {
  background: #27ae60;
  color: white;
}

.status.banned {
  background: #e74c3c;
  color: white;
}

.status.frozen {
  background: #3498db;
  color: white;
}

.no-vendors {
  text-align: center;
  padding: 2rem;
  color: #7f8c8d;
}

.user-management {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin: 2rem 0;
}

.tabs {
  display: flex;
  border-bottom: 1px solid #e0e0e0;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.tab-button {
  padding: 0.75rem 1.5rem;
  background: none;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  font-weight: 500;
  color: #7f8c8d;
  transition: all 0.3s ease;
}

.tab-button.active {
  color: #3498db;
  border-bottom-color: #3498db;
}

.filters {
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
}

.search-input, .status-filter {
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 1rem;
}

.search-input {
  flex: 1;
  min-width: 250px;
}

.status-filter {
  min-width: 150px;
}

.user-list {
  max-height: 500px;
  overflow-y: auto;
}

.user-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  margin-bottom: 0.75rem;
  transition: background-color 0.3s ease;
}

.user-item:hover {
  background-color: #f8f9fa;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 1rem;
  flex: 1;
}

.user-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background: #3498db;
  color: white;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  font-size: 1.2rem;
}

.user-avatar.admin {
  background: #e74c3c;
}

.user-avatar.vendor {
  background: #f39c12;
}

.user-avatar.customer {
  background: #27ae60;
}

.user-details h4 {
  margin: 0 0 0.25rem 0;
  color: #2c3e50;
}

.user-details p {
  margin: 0 0 0.5rem 0;
  color: #7f8c8d;
  font-size: 0.9rem;
}

.user-meta {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
  align-items: center;
}

.user-role {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
}

.user-role.admin {
  background: #e74c3c;
  color: white;
}

.user-role.vendor {
  background: #f39c12;
  color: white;
}

.user-role.customer {
  background: #27ae60;
  color: white;
}

.user-role.super_admin {
  background: #9b59b6;
  color: white;
}

.user-status {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
}

.user-status.active {
  background: #27ae60;
  color: white;
}

.user-status.banned {
  background: #e74c3c;
  color: white;
}

.user-status.frozen {
  background: #3498db;
  color: white;
}

.user-status.inactive {
  background: #95a5a6;
  color: white;
}

.commission-rate {
  background: #9b59b6;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
}

.creator-info, .business-info {
  margin-top: 0.5rem;
}

.creator-info small, .business-info small {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.warnings {
  margin-top: 0.5rem;
}

.warning-count {
  background: #f39c12;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.8rem;
}

.user-actions {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.current-user {
  color: #7f8c8d;
  font-style: italic;
  padding: 0.5rem;
}

.create-admin-form {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin: 2rem 0;
}

.create-admin-form h3 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1rem;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #2c3e50;
}

.form-group input, .form-group select, .form-group textarea {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 1rem;
  transition: border-color 0.3s ease;
}

.form-group input:focus, .form-group select:focus, .form-group textarea:focus {
  outline: none;
  border-color: #3498db;
}

/* Modal Styles */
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
}

.modal {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal h3 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
}

.modal-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 1.5rem;
}

/* Rest of existing styles remain the same */
.customer-section {
  text-align: center;
}

.customer-section h2 {
  color: #2c3e50;
  margin-bottom: 1rem;
}

.customer-section p {
  color: #7f8c8d;
  margin-bottom: 2rem;
  font-size: 1.1rem;
}

.recent-activity {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-top: 2rem;
}

.recent-activity h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.activity-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.activity-item {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem;
  background: #f8f9fa;
  border-radius: 5px;
}

.activity-icon {
  font-size: 1.2rem;
}

.activity-text {
  flex: 1;
  color: #2c3e50;
}

.recent-orders {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-top: 2rem;
}

.recent-orders h3 {
  margin: 0 0 1rem 0;
  color: #2c3e50;
}

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.order-item {
  padding: 1rem;
  border: 1px solid #e0e0e0;
  border-radius: 8px;
}

.order-info h4 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
}

.order-info p {
  margin: 0.25rem 0;
  color: #7f8c8d;
}

.order-status {
  padding: 0.25rem 0.75rem;
  border-radius: 15px;
  font-size: 0.8rem;
  font-weight: 500;
}

.order-status.pending {
  background: #f39c12;
  color: white;
}

.order-status.delivered {
  background: #27ae60;
  color: white;
}

.order-status.shipped {
  background: #3498db;
  color: white;
}

.featured-products {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  margin-top: 2rem;
}

.featured-products h3 {
  margin: 0 0 1.5rem 0;
  color: #2c3e50;
  text-align: center;
}

.products-preview {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
}

.product-preview {
  border: 1px solid #e0e0e0;
  border-radius: 8px;
  padding: 1rem;
  text-align: center;
  transition: transform 0.3s ease;
}

.product-preview:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.preview-image {
  width: 100%;
  height: 120px;
  background: #f8f9fa;
  border-radius: 5px;
  margin-bottom: 1rem;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.preview-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.no-image {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.preview-info h4 {
  margin: 0 0 0.5rem 0;
  color: #2c3e50;
  font-size: 1rem;
}

.preview-price {
  color: #27ae60;
  font-weight: bold;
  margin: 0;
  font-size: 1.1rem;
}

@media (max-width: 768px) {
  .form-row {
    grid-template-columns: 1fr;
  }
  
  .stats-grid {
    grid-template-columns: 1fr;
  }
  
  .dashboard-actions {
    flex-direction: column;
  }
  
  .dashboard-actions .btn {
    width: 100%;
    text-align: center;
  }
  
  .products-preview {
    grid-template-columns: 1fr;
  }
  
  .user-item {
    flex-direction: column;
    align-items: flex-start;
    gap: 1rem;
  }

  .user-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .tabs {
    flex-direction: column;
  }

  .tab-button {
    text-align: left;
  }

  .filters {
    flex-direction: column;
  }

  .search-input, .status-filter {
    min-width: auto;
  }

  .user-meta {
    flex-direction: column;
    align-items: flex-start;
  }

  .stats-row {
    grid-template-columns: 1fr;
    gap: 0.5rem;
  }

  .stats-row.header {
    display: none;
  }

  .vendor-item {
    flex-direction: column;
    text-align: center;
  }

  .stats-cards {
    grid-template-columns: 1fr;
  }
}
</style>