<template>
  <nav class="navbar" :class="{ 'scrolled': isScrolled }">
    <!-- Top Bar -->
    <div class="top-bar">
      <div class="container">
        <div class="top-bar-content">
          <div class="top-bar-left">
            <span>🔥 Hot Deals: Up to 50% OFF!</span>
          </div>
          <div class="top-bar-right">
            <a href="#"><i class="icon-help"></i> Help Center</a>
            <a href="#"><i class="icon-location"></i> Track Order</a>
            <a href="#"><i class="icon-phone"></i> 0700-800-900</a>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Navigation -->
    <div class="main-nav">
      <div class="container">
        <div class="nav-content">
          <!-- Logo -->
          <div class="nav-brand">
            <router-link to="/" class="logo">
              <span class="logo-icon">🛒</span>
              <span class="logo-text">ShopNow</span>
            </router-link>
          </div>

          <!-- Search Bar -->
          <div class="search-bar">
            <div class="search-container">
              <input 
                type="text" 
                v-model="searchQuery" 
                placeholder="Search products, brands and categories..." 
                class="search-input"
                @keyup.enter="performSearch"
              >
              <button class="search-btn" @click="performSearch">
                <i class="icon-search"></i>
              </button>
            </div>
          </div>

          <!-- User Actions -->
          <div class="user-actions">
            <!-- Account -->
            <div class="nav-item account-dropdown" v-if="isAuthenticated">
              <button class="nav-link">
                <i class="icon-user"></i>
                <span class="nav-text">{{ user?.name }}</span>
                <i class="icon-chevron-down"></i>
              </button>
              <div class="dropdown-menu">
                <router-link to="/dashboard" class="dropdown-item">
                  <i class="icon-dashboard"></i> Dashboard
                </router-link>
                <router-link to="/orders" class="dropdown-item">
                  <i class="icon-orders"></i> My Orders
                </router-link>
                <router-link to="/wallet" class="dropdown-item">
                  <i class="icon-wallet"></i> My Wallet
                </router-link>
                <div class="dropdown-divider"></div>
                <button @click="handleLogout" class="dropdown-item logout">
                  <i class="icon-logout"></i> Logout
                </button>
              </div>
            </div>

            <template v-else>
              <router-link to="/login" class="nav-link">
                <i class="icon-user"></i>
                <span class="nav-text">Login</span>
              </router-link>
            </template>

            <!-- Cart -->
            <router-link to="/cart" class="nav-link cart-link">
              <i class="icon-cart"></i>
              <span class="nav-text">Cart</span>
              <span v-if="cartItemCount > 0" class="cart-badge">{{ cartItemCount }}</span>
            </router-link>

            <!-- Admin Quick Access -->
            <div class="nav-item admin-dropdown" v-if="isAdminUser">
              <button class="nav-link admin-btn">
                <i class="icon-admin"></i>
                <span class="nav-text">Admin</span>
                <i class="icon-chevron-down"></i>
              </button>
              <div class="dropdown-menu admin-menu">
                <!-- Regular Admin Links -->
                <router-link to="/admin/dashboard" class="dropdown-item">
                  <i class="icon-dashboard"></i> Admin Dashboard
                </router-link>
                <router-link to="/admin/products" class="dropdown-item">
                  <i class="icon-products"></i> Manage Products
                </router-link>
                <router-link to="/admin/orders" class="dropdown-item">
                  <i class="icon-orders"></i> Manage Orders
                </router-link>
                <router-link to="/admin/withdrawals" class="dropdown-item">
                  <i class="icon-withdraw"></i> Withdrawals
                </router-link>
                
                <!-- Super Admin Exclusive Links -->
                <template v-if="user?.role === ROLES.SUPER_ADMIN">
                  <div class="dropdown-divider"></div>
                  <router-link to="/admin/super-admin" class="dropdown-item super-admin-item">
                    <i class="icon-super-admin"></i> Super Admin Panel
                  </router-link>
                  <router-link to="/admin/manage-users" class="dropdown-item">
                    <i class="icon-users"></i> Manage Users
                  </router-link>
                  <router-link to="/admin/manage-admins" class="dropdown-item">
                    <i class="icon-staff"></i> Manage Admins
                  </router-link>
                  <router-link to="/admin/system-settings" class="dropdown-item">
                    <i class="icon-settings"></i> System Settings
                  </router-link>
                </template>
                
                <!-- Vendor-specific links -->
                <template v-if="user?.role === ROLES.VENDOR">
                  <div class="dropdown-divider"></div>
                  <router-link to="/vendor/products" class="dropdown-item">
                    <i class="icon-products"></i> My Products
                  </router-link>
                  <router-link to="/vendor/earnings" class="dropdown-item">
                    <i class="icon-wallet"></i> My Earnings
                  </router-link>
                </template>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Category Navigation -->
    <div class="category-nav">
      <div class="container">
        <div class="category-menu">
          <button class="category-toggle" @click="toggleCategoryMenu">
            <i class="icon-menu"></i>
            <span>All Categories</span>
            <i class="icon-chevron-down"></i>
          </button>

          <div class="nav-links">
            <router-link to="/products?category=electronics" class="nav-link">
              <i class="icon-electronics"></i> Electronics
            </router-link>
            <router-link to="/products?category=fashion" class="nav-link">
              <i class="icon-fashion"></i> Fashion
            </router-link>
            <router-link to="/products?category=home" class="nav-link">
              <i class="icon-home"></i> Home & Garden
            </router-link>
            <router-link to="/products?category=phones" class="nav-link">
              <i class="icon-phone"></i> Phones & Tablets
            </router-link>
            <router-link to="/products?category=computing" class="nav-link">
              <i class="icon-computer"></i> Computing
            </router-link>
            <router-link to="/products?category=supermarket" class="nav-link">
              <i class="icon-supermarket"></i> Supermarket
            </router-link>
          </div>

          <div class="nav-promo">
            <span class="promo-text">🚚 Free shipping on orders over ₦50,000</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Mobile Menu -->
    <div class="mobile-menu" :class="{ 'open': isMobileMenuOpen }">
      <button class="mobile-close" @click="closeMobileMenu">×</button>
      
      <div class="mobile-search">
        <input 
          type="text" 
          placeholder="Search products..." 
          v-model="searchQuery"
          @keyup.enter="performSearch"
        >
        <button @click="performSearch">
          <i class="icon-search"></i>
        </button>
      </div>

      <div class="mobile-nav">
        <router-link to="/" @click="closeMobileMenu">Home</router-link>
        <router-link to="/products" @click="closeMobileMenu">Products</router-link>
        
        <template v-if="isAuthenticated">
          <router-link to="/dashboard" @click="closeMobileMenu">Dashboard</router-link>
          <router-link to="/orders" @click="closeMobileMenu">My Orders</router-link>
          <router-link to="/wallet" @click="closeMobileMenu">My Wallet</router-link>
          
          <!-- Admin Mobile Links -->
          <template v-if="isAdminUser">
            <div class="mobile-menu-divider">Admin</div>
            <router-link to="/admin/dashboard" @click="closeMobileMenu">Admin Dashboard</router-link>
            <router-link to="/admin/products" @click="closeMobileMenu">Manage Products</router-link>
            <router-link to="/admin/orders" @click="closeMobileMenu">Manage Orders</router-link>
            
            <!-- Super Admin Mobile Links -->
            <template v-if="user?.role === ROLES.SUPER_ADMIN">
              <router-link to="/admin/super-admin" @click="closeMobileMenu" class="super-admin-mobile">
                Super Admin Panel
              </router-link>
              <router-link to="/admin/manage-users" @click="closeMobileMenu">Manage Users</router-link>
              <router-link to="/admin/manage-admins" @click="closeMobileMenu">Manage Admins</router-link>
              <router-link to="/admin/system-settings" @click="closeMobileMenu">System Settings</router-link>
            </template>
            
            <!-- Vendor Mobile Links -->
            <template v-if="user?.role === ROLES.VENDOR">
              <router-link to="/vendor/products" @click="closeMobileMenu">My Products</router-link>
              <router-link to="/vendor/earnings" @click="closeMobileMenu">My Earnings</router-link>
            </template>
          </template>
          
          <button @click="handleLogout" class="mobile-logout">Logout</button>
        </template>
        
        <template v-else>
          <router-link to="/login" @click="closeMobileMenu">Login</router-link>
          <router-link to="/register" @click="closeMobileMenu">Register</router-link>
        </template>
      </div>
    </div>

    <!-- Mobile Menu Button -->
    <button class="mobile-menu-btn" @click="toggleMobileMenu">
      <span></span>
      <span></span>
      <span></span>
    </button>
  </nav>
</template>

<script>
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRouter } from 'vue-router';
import { ROLES, isAuthenticated as checkAuth, isAdminUser as checkAdmin, getCurrentUser } from '@/utils/roleGuards';
import { redirectIfRestricted } from '@/utils/accountStatus';


export default {
  name: 'Navigation',
  setup() {
    const user = ref(null);
    const isScrolled = ref(false);
    const isMobileMenuOpen = ref(false);
    const searchQuery = ref('');
    const cartItemCount = ref(0);
    const router = useRouter();
    

    // Use the imported guards with computed properties
    const isAuthenticated = computed(() => {
      return checkAuth();
    });

    const isAdminUser = computed(() => {
      return checkAdmin(user.value);
    });

    const loadUserData = () => {
      user.value = getCurrentUser();
      console.log('🔄 Navigation user data:', { 
        user: user.value,
        role: user.value?.role,
        isAdmin: isAdminUser.value,
        isSuperAdmin: user.value?.role === ROLES.SUPER_ADMIN
      });
    };

    const updateCartCount = () => {
      try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        cartItemCount.value = cart.reduce((total, item) => total + (item.quantity || 0), 0);
      } catch (error) {
        console.error('Error updating cart count:', error);
        cartItemCount.value = 0;
      }
    };

    const handleScroll = () => {
      isScrolled.value = window.scrollY > 50;
    };

    const toggleMobileMenu = () => {
      isMobileMenuOpen.value = !isMobileMenuOpen.value;
      // Prevent body scroll when mobile menu is open
      if (isMobileMenuOpen.value) {
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    };

    const closeMobileMenu = () => {
      isMobileMenuOpen.value = false;
      document.body.style.overflow = '';
    };

    const performSearch = () => {
      if (searchQuery.value.trim()) {
        router.push(`/products?search=${encodeURIComponent(searchQuery.value)}`);
        closeMobileMenu();
        searchQuery.value = ''; // Clear search after performing
      }
    };

    const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      user.value = null;
      closeMobileMenu();
      router.push('/login');
    };

    const toggleCategoryMenu = (event) => {
      const toggle = event.target.closest('.category-toggle');
      if (toggle) {
        toggle.classList.toggle('active');
      }
    };

    onMounted(() => {
      loadUserData();
      updateCartCount();
      
      window.addEventListener('scroll', handleScroll);
      window.addEventListener('cart-update', updateCartCount);
      window.addEventListener('user-updated', loadUserData);
      
      // Listen for storage changes (for cart updates from other tabs)
      window.addEventListener('storage', (e) => {
        if (e.key === 'cart') {
          updateCartCount();
        }
      });
    });

    onUnmounted(() => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('cart-update', updateCartCount);
      window.removeEventListener('user-updated', loadUserData);
      window.removeEventListener('storage', updateCartCount);
      document.body.style.overflow = ''; // Ensure body scroll is restored
    });

    return {
      ROLES,
      user,
      isScrolled,
      isMobileMenuOpen,
      searchQuery,
      cartItemCount,
      isAuthenticated,
      isAdminUser,
      toggleMobileMenu,
      closeMobileMenu,
      performSearch,
      handleLogout,
      toggleCategoryMenu
    };
  }
}
</script>

<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: white;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
}

.navbar.scrolled {
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

/* Top Bar */
.top-bar {
  background: #ff9900;
  color: white;
  padding: 8px 0;
  font-size: 12px;
}

.top-bar-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.top-bar-right {
  display: flex;
  gap: 20px;
}

.top-bar-right a {
  color: white;
  text-decoration: none;
  display: flex;
  align-items: center;
  gap: 5px;
  transition: opacity 0.3s ease;
}

.top-bar-right a:hover {
  opacity: 0.8;
}

/* Main Navigation */
.main-nav {
  padding: 15px 0;
  border-bottom: 1px solid #eee;
}

.nav-content {
  display: flex;
  align-items: center;
  gap: 30px;
}

/* Logo */
.nav-brand .logo {
  display: flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  font-size: 24px;
  font-weight: bold;
  color: #ff9900;
}

.logo-icon {
  font-size: 28px;
}

.logo-text {
  background: linear-gradient(45deg, #ff9900, #ff6600);
  background-clip: text;
  -webkit-background-clip: text;
  color: transparent;
  -webkit-text-fill-color: transparent;
}

/* Search Bar */
.search-bar {
  flex: 1;
  max-width: 600px;
}

.search-container {
  display: flex;
  background: white;
  border: 2px solid #ff9900;
  border-radius: 25px;
  overflow: hidden;
  box-shadow: 0 2px 10px rgba(255, 153, 0, 0.2);
}

.search-input {
  flex: 1;
  border: none;
  padding: 12px 20px;
  font-size: 14px;
  outline: none;
}

.search-btn {
  background: #ff9900;
  border: none;
  padding: 0 20px;
  color: white;
  cursor: pointer;
  transition: background 0.3s ease;
}

.search-btn:hover {
  background: #ff6600;
}

/* User Actions */
.user-actions {
  display: flex;
  align-items: center;
  gap: 20px;
}

.nav-item {
  position: relative;
}

.nav-link {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 12px;
  text-decoration: none;
  color: #333;
  border: none;
  background: none;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.3s ease;
  font-size: 14px;
  white-space: nowrap;
}

.nav-link:hover {
  background: #f5f5f5;
  color: #ff9900;
}

.cart-link {
  position: relative;
}

.cart-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  background: #ff4444;
  color: white;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
}

.admin-btn {
  background: linear-gradient(45deg, #667eea, #764ba2);
  color: white;
}

.admin-btn:hover {
  background: linear-gradient(45deg, #764ba2, #667eea);
  color: white;
}

/* Dropdown Menus */
.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: white;
  min-width: 220px;
  box-shadow: 0 5px 25px rgba(0, 0, 0, 0.15);
  border-radius: 8px;
  padding: 8px 0;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: all 0.3s ease;
  z-index: 1000;
}

.nav-item:hover .dropdown-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  text-decoration: none;
  color: #333;
  transition: all 0.3s ease;
  border: none;
  background: none;
  width: 100%;
  text-align: left;
  font-size: 14px;
  border-radius: 0;
}

.dropdown-item:hover {
  background: #f8f9fa;
  color: #ff9900;
}

.dropdown-item.logout {
  color: #ff4444;
}

.dropdown-item.logout:hover {
  background: #ffeaea;
}

.dropdown-divider {
  height: 1px;
  background: #eee;
  margin: 8px 0;
}

/* Super Admin Specific Styles */
.super-admin-item {
  background: linear-gradient(45deg, #667eea, #764ba2) !important;
  color: white !important;
  margin: 2px 8px !important;
  border-radius: 6px !important;
}

.super-admin-item:hover {
  background: linear-gradient(45deg, #764ba2, #667eea) !important;
  color: white !important;
}

/* Category Navigation */
.category-nav {
  background: #f8f9fa;
  border-bottom: 1px solid #eee;
}

.category-menu {
  display: flex;
  align-items: center;
  gap: 30px;
  padding: 10px 0;
}

.category-toggle {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #ff9900;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  transition: background 0.3s ease;
  white-space: nowrap;
}

.category-toggle:hover {
  background: #ff6600;
}

.category-toggle.active {
  background: #ff6600;
}

.nav-links {
  display: flex;
  gap: 25px;
  flex: 1;
  overflow-x: auto;
  padding: 5px 0;
}

.nav-links .nav-link {
  padding: 8px 0;
  color: #666;
  font-weight: 500;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
}

.nav-links .nav-link:hover,
.nav-links .nav-link.router-link-active {
  color: #ff9900;
  border-bottom-color: #ff9900;
}

.nav-promo .promo-text {
  color: #ff6600;
  font-weight: 500;
  font-size: 14px;
  white-space: nowrap;
}

/* Mobile Menu */
.mobile-menu-btn {
  display: none;
  flex-direction: column;
  gap: 4px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px;
}

.mobile-menu-btn span {
  width: 20px;
  height: 2px;
  background: #333;
  transition: all 0.3s ease;
}

.mobile-menu {
  position: fixed;
  top: 0;
  left: -100%;
  width: 300px;
  height: 100vh;
  background: white;
  box-shadow: 2px 0 10px rgba(0, 0, 0, 0.1);
  transition: left 0.3s ease;
  z-index: 1001;
  padding: 20px;
  overflow-y: auto;
}

.mobile-menu.open {
  left: 0;
}

.mobile-close {
  position: absolute;
  top: 15px;
  right: 15px;
  background: none;
  border: none;
  font-size: 24px;
  cursor: pointer;
  color: #666;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mobile-search {
  display: flex;
  margin-bottom: 20px;
  border: 1px solid #ddd;
  border-radius: 6px;
  overflow: hidden;
}

.mobile-search input {
  flex: 1;
  border: none;
  padding: 10px;
  outline: none;
  font-size: 14px;
}

.mobile-search button {
  background: #ff9900;
  border: none;
  padding: 0 15px;
  color: white;
  cursor: pointer;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.mobile-nav a {
  padding: 12px 0;
  text-decoration: none;
  color: #333;
  border-bottom: 1px solid #eee;
  font-weight: 500;
  transition: color 0.3s ease;
}

.mobile-nav a.router-link-active {
  color: #ff9900;
}

.mobile-nav a:hover {
  color: #ff9900;
}

.mobile-menu-divider {
  padding: 12px 0;
  color: #7f8c8d;
  font-weight: bold;
  border-bottom: 1px solid #eee;
  margin: 10px 0;
  text-transform: uppercase;
  font-size: 12px;
}

.super-admin-mobile {
  background: linear-gradient(45deg, #667eea, #764ba2) !important;
  color: white !important;
  border-radius: 6px !important;
  margin: 5px 0 !important;
  padding: 12px 15px !important;
}

.mobile-logout {
  padding: 12px 0;
  background: none;
  border: none;
  color: #ff4444;
  text-align: left;
  border-bottom: 1px solid #eee;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.3s ease;
}

.mobile-logout:hover {
  color: #cc0000;
}

/* Icons */
.icon-help::before { content: "❓"; }
.icon-location::before { content: "📍"; }
.icon-phone::before { content: "📞"; }
.icon-user::before { content: "👤"; }
.icon-dashboard::before { content: "📊"; }
.icon-orders::before { content: "📦"; }
.icon-wallet::before { content: "💰"; }
.icon-logout::before { content: "🚪"; }
.icon-cart::before { content: "🛒"; }
.icon-admin::before { content: "⚙️"; }
.icon-products::before { content: "📋"; }
.icon-withdraw::before { content: "💸"; }
.icon-users::before { content: "👥"; }
.icon-staff::before { content: "👨‍💼"; }
.icon-search::before { content: "🔍"; }
.icon-menu::before { content: "☰"; }
.icon-chevron-down::before { content: "⌄"; }
.icon-electronics::before { content: "📱"; }
.icon-fashion::before { content: "👕"; }
.icon-home::before { content: "🏠"; }
.icon-computer::before { content: "💻"; }
.icon-supermarket::before { content: "🛍️"; }
.icon-super-admin::before { content: "👑"; }
.icon-settings::before { content: "⚙️"; }

/* Responsive Design */
@media (max-width: 1024px) {
  .nav-links {
    gap: 15px;
  }
  
  .nav-links .nav-link {
    font-size: 13px;
  }
  
  .search-bar {
    max-width: 400px;
  }
}

@media (max-width: 768px) {
  .top-bar,
  .category-nav {
    display: none;
  }
  
  .nav-content {
    gap: 15px;
    justify-content: space-between;
  }
  
  .search-bar {
    display: none;
  }
  
  .user-actions .nav-text {
    display: none;
  }
  
  .mobile-menu-btn {
    display: flex;
  }
  
  .main-nav {
    padding: 10px 0;
  }
  
  .nav-brand .logo-text {
    font-size: 18px;
  }
}

@media (max-width: 480px) {
  .user-actions {
    gap: 10px;
  }
  
  .nav-link {
    padding: 6px 8px;
  }
  
  .mobile-menu {
    width: 280px;
  }
  
  .container {
    padding: 0 15px;
  }
}

/* Scrollbar for nav-links */
.nav-links::-webkit-scrollbar {
  height: 4px;
}

.nav-links::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.nav-links::-webkit-scrollbar-thumb {
  background: #ff9900;
  border-radius: 2px;
}

.nav-links::-webkit-scrollbar-thumb:hover {
  background: #ff6600;
}

/* Ensure dropdowns stay on top */
.dropdown-menu {
  z-index: 1002;
}

.mobile-menu {
  z-index: 1003;
}

.mobile-menu-btn {
  z-index: 1004;
}
</style>