<template>
  <!-- This component doesn't render anything, just handles status checks -->
</template>

<script>
import { checkAccountStatus } from '@/utils/accountStatus';

export default {
  name: 'AccountStatusChecker',
  mounted() {
    this.checkStatusPeriodically();
  },
  methods: {
    checkStatusPeriodically() {
      // Check status every 30 seconds
      setInterval(() => {
        this.checkAccountStatus();
      }, 30000);
    },
    
    async checkAccountStatus() {
      const token = localStorage.getItem('token');
      if (!token) return;
      
      const status = checkAccountStatus();
      const currentRoute = this.$route.path;
      
      // Redirect if needed
      if (status.status === 'banned' && currentRoute !== '/banned-account') {
        this.$router.push('/banned-account');
      } 
      else if (status.status === 'frozen' && 
               !currentRoute.startsWith('/frozen-account') && 
               !this.isAllowedFrozenRoute(currentRoute)) {
        this.$router.push('/frozen-account');
      }
      else if (status.status === 'inactive' && currentRoute !== '/inactive-account') {
        this.$router.push('/inactive-account');
      }
    },
    
    isAllowedFrozenRoute(route) {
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
    }
  }
}
</script>



