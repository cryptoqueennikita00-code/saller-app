// Role constants
export const ROLES = {
  CUSTOMER: 'customer',
  VENDOR: 'vendor',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin'
};

// Normal user roles (customers)
export const NORMAL_USER_ROLES = [ROLES.CUSTOMER];

// Admin roles that can manage products
export const ADMIN_ROLES = [ROLES.ADMIN, ROLES.VENDOR, ROLES.SUPER_ADMIN];

// Check if user has required role
export const hasRole = (user, requiredRoles) => {
  const userRole = user?.role || ROLES.CUSTOMER;
  return requiredRoles.includes(userRole);
};

// Check if user is authenticated
export const isAuthenticated = () => {
  return !!localStorage.getItem('token');
};

// Get current user
export const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || '{}');
  } catch (error) {
    return {};
  }
};

// Check if user is normal customer
export const isNormalUser = (user) => {
  return NORMAL_USER_ROLES.includes(user?.role);
};

// Check if user is admin/vendor
export const isAdminUser = (user) => {
  return ADMIN_ROLES.includes(user?.role);
};

// Admin guard
export const adminGuard = (to, from, next) => {
  const user = getCurrentUser();
  
  if (!isAuthenticated()) {
    next('/login');
  } else if (!hasRole(user, ADMIN_ROLES)) {
    alert('Access denied. Admin privileges required.');
    next('/dashboard');
  } else {
    next();
  }
};

// Super admin guard  
export const superAdminGuard = (to, from, next) => {
  const user = getCurrentUser();
  
  if (!isAuthenticated()) {
    next('/login');
  } else if (!hasRole(user, [ROLES.SUPER_ADMIN])) {
    alert('Access denied. Super admin privileges required.');
    next('/dashboard');
  } else {
    next();
  }
};

// Vendor guard (for product management)
export const vendorGuard = (to, from, next) => {
  const user = getCurrentUser();
  
  if (!isAuthenticated()) {
    next('/login');
  } else if (!hasRole(user, ADMIN_ROLES)) {
    alert('Access denied. Vendor/Admin privileges required to manage products.');
    next('/dashboard');
  } else {
    next();
  }
};

// Normal user guard (restrict admin pages)
export const normalUserGuard = (to, from, next) => {
  const user = getCurrentUser();
  
  if (!isAuthenticated()) {
    next('/login');
  } else if (hasRole(user, ADMIN_ROLES)) {
    // Redirect admin users away from normal user pages if needed
    next('/admin/dashboard');
  } else {
    next();
  }
};

// Guest guard (for login/register pages)
export const guestGuard = (to, from, next) => {
  if (isAuthenticated()) {
    const user = getCurrentUser();
    if (hasRole(user, ADMIN_ROLES)) {
      next('/admin/dashboard');
    } else {
      next('/dashboard');
    }
  } else {
    next();
  }
};

// Auth guard (for protected pages)
export const authGuard = (to, from, next) => {
  if (!isAuthenticated()) {
    next('/login');
  } else {
    next();
  }
};