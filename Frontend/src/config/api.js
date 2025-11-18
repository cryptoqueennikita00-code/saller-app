const API_CONFIG = {
  BASE_URL: process.env.NODE_ENV === 'production' 
    ? 'https://your-production-domain.com/api'
    : 'http://localhost:5000/api',
  
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/auth/login',
      REGISTER: '/auth/register',
      PROFILE: '/auth/profile'
    },
    USERS: {
      LIST: '/users',
      CREATE: '/users',
      UPDATE: '/users/:id'
    },
    PRODUCTS: {
      LIST: '/products',
      CREATE: '/products',
      UPDATE: '/products/:id',
      DELETE: '/products/:id'
    },
    ORDERS: {
      LIST: '/orders',
      CREATE: '/orders',
      UPDATE: '/orders/:id'
    },
    WALLET: {
      BALANCE: '/wallet/balance',
      DEPOSIT: '/wallet/deposit',
      WITHDRAW: '/wallet/withdraw',
      TRANSACTIONS: '/wallet/transactions'
    },
    ADMIN: {
      DASHBOARD: '/admin/dashboard',
      DASHBOARD_STATS: '/admin/dashboard-stats', // Added for master admin stats
      CREATE_STAFF: '/admin/create-staff',
      STAFF_LIST: '/admin/staff',
      ADMINS: '/admin/admins', // Added
      CREATE_ADMIN: '/admin/create-admin', // Added
      UPDATE_ADMIN: '/admin/admins/:id', // Added
      DELETE_ADMIN: '/admin/admins/:id', // Added
      ACTIVATE_ADMIN: '/admin/admins/:id/activate' // Added
    },
    MASTER_ADMIN: {
      USERS: '/master-admin/users',
      TRANSACTIONS: '/master-admin/transactions',
      FREEZE_USER: '/master-admin/users/:id/freeze',
      ADD_WARNING: '/master-admin/users/:id/warnings',
      APPROVE_WITHDRAWAL: '/master-admin/transactions/:id/approve'
    }
  }
};

export default API_CONFIG;