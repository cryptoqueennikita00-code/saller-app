// src/router/index.js
import { createRouter, createWebHistory } from 'vue-router';
import Home from '../views/Home.vue';
import Login from '../views/Login.vue';
import Register from '../views/Register.vue';
import Dashboard from '../views/Dashboard.vue';
import Products from '../views/Products.vue';
import OrderHistory from '../views/OrderHistory.vue';
import Cart from '../views/Cart.vue';
import Wallet from '../views/Wallet.vue';
import PaymentVerify from '@/views/PaymentVerify.vue';
import ProductDetail from '../views/ProductDetail.vue';

// Import account status pages
import BannedAccount from '../views/BannedAccount.vue';
import FrozenAccount from '../views/FrozenAccount.vue';
import InactiveAccount from '../views/InactiveAccount.vue';

const routes = [
  { 
    path: '/', 
    component: Home 
  },
  { 
    path: '/login', 
    component: Login,
    meta: { requiresGuest: true }
  },
  { 
    path: '/register', 
    component: Register,
    meta: { requiresGuest: true }
  },
  { 
    path: '/dashboard', 
    component: Dashboard, 
    meta: { requiresAuth: true } 
  },
  { 
    path: '/products', 
    component: Products 
  },
  {
    path: '/product/:id',
    name: 'ProductDetail',
    component: ProductDetail
  },
  { 
    path: '/orders', 
    component: OrderHistory, 
    meta: { requiresAuth: true } 
  },
  { 
    path: '/payment/verify', 
    component: PaymentVerify, 
    meta: { requiresAuth: true } 
  },
  { 
    path: '/cart', 
    component: Cart, 
    meta: { requiresAuth: true } 
  },
  { 
    path: '/wallet', 
    component: Wallet, 
    meta: { requiresAuth: true } 
  },
  
  // Account status routes - NO AUTH REQUIRED (they handle their own logic)
  { 
    path: '/banned-account', 
    component: BannedAccount,
    meta: { public: true }
  },
  { 
    path: '/frozen-account', 
    component: FrozenAccount,
    meta: { public: true }
  },
  { 
    path: '/inactive-account', 
    component: InactiveAccount,
    meta: { public: true }
  },
  
  // CUSTOMER ROUTES
  { 
    path: '/customer/dashboard', 
    name: 'CustomerDashboard',
    component: () => import('../views/customer/Dashboard.vue'),
    meta: { requiresAuth: true, requiresCustomer: true }
  },
  
  // VENDOR ROUTES
  { 
    path: '/vendor/dashboard', 
    name: 'VendorDashboard',
    component: () => import('../views/vendor/Dashboard.vue'),
    meta: { requiresAuth: true, requiresVendor: true, requiresActiveAccount: true }
  },
  { 
    path: '/manage-products', 
    component: () => import('../views/admin/ProductManagement.vue'),
    meta: { requiresVendor: true, requiresActiveAccount: true }
  },
  
  // ADMIN ROUTES
  {
    path: '/admin/dashboard',
    name: 'AdminDashboard',
    component: () => import('../views/admin/Dashboard.vue'),
    meta: { requiresAdmin: true, requiresActiveAccount: true }
  },
  {
    path: '/admin/manage-staff',
    name: 'ManageStaff',
    component: () => import('../views/admin/ManageStaff.vue'),
    meta: { requiresMasterAdmin: true, requiresActiveAccount: true }
  },
  {
    path: '/admin/products',
    name: 'AdminProducts',
    component: () => import('../views/admin/Products.vue'),
    meta: { requiresAdmin: true, requiresActiveAccount: true }
  },
  {
    path: '/admin/orders',
    name: 'AdminOrders',
    component: () => import('../views/admin/OrderManagement.vue'),
    meta: { requiresAdmin: true, requiresActiveAccount: true }
  },
  {
    path: '/admin/users',
    name: 'UserManagement',
    component: () => import('../views/admin/UserManagement.vue'),
    meta: { requiresAdmin: true, requiresActiveAccount: true }
  },
  
  // MASTER ADMIN & SUPER ADMIN ROUTES
  {
    path: '/master-admin',
    name: 'MasterAdmin',
    component: () => import('../views/admin/MasterAdmin.vue'),
    meta: { requiresMasterAdmin: true, requiresActiveAccount: true }
  },
  {
    path: '/master-admin/users',
    name: 'MasterAdminUsers',
    component: () => import('../views/admin/MasterAdminUser.vue'),
    meta: { requiresMasterAdmin: true, requiresActiveAccount: true }
  },
  {
    path: '/master-admin/transactions',
    name: 'MasterAdminTransactions',
    component: () => import('../views/admin/MasterAdminTransactions.vue'),
    meta: { requiresMasterAdmin: true, requiresActiveAccount: true }
  },
  
  // 404 Page
  {
    path: '/:pathMatch(.*)*',
    redirect: '/'
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

// Role constants
const ROLES = {
  CUSTOMER: 'customer',
  VENDOR: 'vendor',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
  MASTER_ADMIN: 'master_admin'
};

// Check account status from localStorage - FIXED: Handle undefined values properly
const checkAccountStatus = () => {
  try {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    // FIXED: Properly handle undefined values - treat undefined as false
    const isBanned = user.isBanned === true; // Only true if explicitly true
    const isFrozen = user.isFrozen === true; // Only true if explicitly true
    const isActive = user.isActive !== false; // Default to true if undefined or true
    
    console.log('🔍 Account Status Check:', { 
      isBanned, 
      isFrozen, 
      isActive,
      rawUser: user 
    });

    if (isBanned) {
      return { status: 'banned', user };
    }
    if (isFrozen) {
      return { status: 'frozen', user };
    }
    if (!isActive) {
      return { status: 'inactive', user };
    }
    
    return { status: 'active', user };
  } catch (error) {
    console.error('Error checking account status:', error);
    return { status: 'unknown', user: null };
  }
};

// Check if user account is restricted - FIXED: Handle undefined values properly
const checkAccountRestrictions = (user) => {
  if (!user || typeof user !== 'object') {
    return { restricted: false };
  }

  // FIXED: Properly handle undefined values
  const isBanned = user.isBanned === true; // Only true if explicitly true
  const isFrozen = user.isFrozen === true; // Only true if explicitly true
  const isActive = user.isActive !== false; // Default to true if undefined or true

  console.log('🔍 Account Restrictions Check:', { 
    isBanned, 
    isFrozen, 
    isActive,
    user 
  });

  // Banned users - most restrictive
  if (isBanned) {
    return {
      restricted: true,
      type: 'banned',
      message: 'Your account has been banned. Please contact support.',
      redirect: '/banned-account'
    };
  }
  
  // Frozen users - CANNOT access any admin/vendor features
  if (isFrozen) {
    return {
      restricted: true,
      type: 'frozen',
      message: 'Your account has been frozen. Administrative features are unavailable.',
      redirect: '/frozen-account'
    };
  }
  
  // Inactive users
  if (!isActive) {
    return {
      restricted: true,
      type: 'inactive',
      message: 'Your account is inactive. Please contact administrator.',
      redirect: '/inactive-account'
    };
  }
  
  return { restricted: false };
};

// Public routes that don't require auth check
const PUBLIC_ROUTES = [
  '/login',
  '/register',
  '/',
  '/products',
  '/product'
];

// Routes that frozen users can access (READ-ONLY basic features)
const ALLOWED_FROZEN_ROUTES = [
  '/frozen-account',
  '/banned-account', 
  '/inactive-account',
  '/customer/dashboard',
  '/products',
  '/product',
  '/orders',
  '/cart',
  '/wallet'
];

// Check if route requires active account (no frozen accounts allowed)
const requiresActiveAccount = (route) => {
  return route.meta.requiresActiveAccount || 
         route.meta.requiresAdmin || 
         route.meta.requiresVendor ||
         route.meta.requiresMasterAdmin ||
         route.path.includes('/admin/') ||
         route.path.includes('/vendor/') ||
         route.path.includes('/manage-');
};

// Periodic status checker
let statusCheckInterval = null;

const startStatusChecker = () => {
  // Clear existing interval
  if (statusCheckInterval) {
    clearInterval(statusCheckInterval);
  }
  
  // Check status every 30 seconds
  statusCheckInterval = setInterval(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      clearInterval(statusCheckInterval);
      return;
    }
    
    const status = checkAccountStatus();
    const currentRoute = router.currentRoute.value.path;
    
    console.log('🕒 Periodic Status Check:', { 
      status: status.status, 
      currentRoute 
    });
    
    // Redirect if needed
    if (status.status === 'banned' && currentRoute !== '/banned-account') {
      router.push('/banned-account');
    } 
    else if (status.status === 'frozen' && 
             !currentRoute.startsWith('/frozen-account') && 
             !isAllowedFrozenRoute(currentRoute)) {
      router.push('/frozen-account');
    }
    else if (status.status === 'inactive' && currentRoute !== '/inactive-account') {
      router.push('/inactive-account');
    }
  }, 30000);
};

const isAllowedFrozenRoute = (route) => {
  const allowedRoutes = [
    '/frozen-account',
    '/banned-account', 
    '/inactive-account',
    '/products',
    '/product'
  ];
  
  // Only allow customer dashboard for frozen customers
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  if (user.role === 'customer' && route.startsWith('/customer/dashboard')) {
    return true;
  }
  
  return allowedRoutes.some(allowedRoute => route.startsWith(allowedRoute));
};

// Stop status checker
const stopStatusChecker = () => {
  if (statusCheckInterval) {
    clearInterval(statusCheckInterval);
    statusCheckInterval = null;
  }
};

router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('token');
  let user = null;
  
  try {
    user = JSON.parse(localStorage.getItem('user') || '{}');
  } catch (error) {
    console.error('Error parsing user data:', error);
    user = {};
  }
  
  const userRole = user?.role || ROLES.CUSTOMER;

  console.log('🔐 Navigation Guard:', { 
    to: to.path, 
    userRole, 
    isBanned: user?.isBanned,
    isFrozen: user?.isFrozen,
    isActive: user?.isActive,
    // Show how we're interpreting the values
    interpreted: {
      isBanned: user?.isBanned === true,
      isFrozen: user?.isFrozen === true,
      isActive: user?.isActive !== false
    }
  });

  // Start/stop status checker based on authentication
  if (token && !statusCheckInterval) {
    startStatusChecker();
  } else if (!token && statusCheckInterval) {
    stopStatusChecker();
  }

  // Check account restrictions with proper undefined handling
  const restrictions = checkAccountRestrictions(user);
  
  // Handle restricted accounts
  if (restrictions.restricted) {
    console.log('🚫 Account restricted:', restrictions.type, restrictions.message);
    
    // Always allow access to the restriction page itself
    if (to.path === restrictions.redirect) {
      next();
      return;
    }
    
    // Banned users can only access banned page and public routes
    if (restrictions.type === 'banned') {
      if (PUBLIC_ROUTES.some(route => to.path.startsWith(route)) || to.path === '/banned-account') {
        next();
      } else {
        next('/banned-account');
      }
      return;
    }
    
    // FROZEN USERS: Strict restrictions
    if (restrictions.type === 'frozen') {
      // Check if this route requires active account (admin/vendor features)
      if (requiresActiveAccount(to)) {
        console.log('❌ Frozen account attempting to access restricted route:', to.path);
        next('/frozen-account');
        return;
      }
      
      // Allow basic routes only
      const isAllowedRoute = ALLOWED_FROZEN_ROUTES.some(route => to.path.startsWith(route)) ||
                            PUBLIC_ROUTES.some(route => to.path.startsWith(route));
      
      // Special case: only allow customer dashboard for frozen customers
      if (to.path.startsWith('/customer/dashboard') && userRole !== ROLES.CUSTOMER) {
        next('/frozen-account');
        return;
      }
      
      if (isAllowedRoute) {
        next();
      } else {
        next('/frozen-account');
      }
      return;
    }
    
    // Inactive users
    if (restrictions.type === 'inactive') {
      if (PUBLIC_ROUTES.some(route => to.path.startsWith(route)) || to.path === '/inactive-account') {
        next();
      } else {
        next('/inactive-account');
      }
      return;
    }
  }

  // Redirect authenticated users away from auth pages
  if (to.meta.requiresGuest && token) {
    console.log('🔄 Redirecting authenticated user from auth page');
    
    // Don't redirect if account is restricted
    if (restrictions.restricted) {
      next(restrictions.redirect);
      return;
    }
    
    // Normal redirect based on role
    if (['admin', 'super_admin', 'master_admin'].includes(userRole)) {
      next('/admin/dashboard');
    } else if (userRole === ROLES.VENDOR) {
      next('/vendor/dashboard');
    } else {
      next('/customer/dashboard');
    }
    return;
  }

  // Check authentication for protected routes
  if ((to.meta.requiresAuth || to.meta.requiresAdmin || to.meta.requiresVendor || 
       to.meta.requiresCustomer || to.meta.requiresMasterAdmin) && !token) {
    console.log('🚫 No token, redirecting to login');
    next('/login');
    return;
  }

  // Check customer access
  if (to.meta.requiresCustomer && userRole !== ROLES.CUSTOMER) {
    console.log('🚫 Customer access denied for role:', userRole);
    
    if (['admin', 'super_admin', 'master_admin'].includes(userRole)) {
      next('/admin/dashboard');
    } else if (userRole === ROLES.VENDOR) {
      next('/vendor/dashboard');
    } else {
      next('/dashboard');
    }
    return;
  }

  // Check vendor access (vendors and above)
  if (to.meta.requiresVendor && userRole !== ROLES.VENDOR && 
      !['admin', 'super_admin', 'master_admin'].includes(userRole)) {
    console.log('🚫 Vendor access denied for role:', userRole);
    
    if (userRole === ROLES.CUSTOMER) {
      next('/customer/dashboard');
    } else {
      next('/dashboard');
    }
    return;
  }

  // Check admin access (admins and above)
  if (to.meta.requiresAdmin && !['admin', 'super_admin', 'master_admin'].includes(userRole)) {
    console.log('🚫 Admin access denied for role:', userRole);
    
    if (userRole === ROLES.CUSTOMER) {
      next('/customer/dashboard');
    } else if (userRole === ROLES.VENDOR) {
      next('/vendor/dashboard');
    } else {
      next('/dashboard');
    }
    return;
  }

  // Check master admin access (master/super admins only)
  if (to.meta.requiresMasterAdmin && userRole !== ROLES.MASTER_ADMIN && userRole !== ROLES.SUPER_ADMIN) {
    console.log('🚫 Master admin access denied for role:', userRole);
    next('/admin/dashboard');
    return;
  }

  // Default redirect for root path based on role
  if (to.path === '/' && token) {
    if (restrictions.restricted) {
      next(restrictions.redirect);
    } else if (['admin', 'super_admin', 'master_admin'].includes(userRole)) {
      next('/admin/dashboard');
    } else if (userRole === ROLES.VENDOR) {
      next('/vendor/dashboard');
    } else {
      next('/customer/dashboard');
    }
    return;
  }

  next();
});

// Handle router errors
router.onError((error) => {
  console.error('Router error:', error);
});

export default router;