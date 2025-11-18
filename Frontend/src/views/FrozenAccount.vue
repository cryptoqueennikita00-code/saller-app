<template>
  <div class="container mx-auto px-4 py-8 text-center">
    <div class="max-w-md mx-auto bg-yellow-50 border border-yellow-200 rounded-lg p-6">
      <div class="text-yellow-600 mb-4">
        <svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
        </svg>
      </div>
      <h1 class="text-2xl font-bold text-yellow-700 mb-4">Account Inactive</h1>
      <p class="text-yellow-600 mb-6">
        Your account is currently inactive. Please contact the administrator to reactivate your account.
      </p>
      <div class="space-y-3">
        <button 
          @click="contactAdmin"
          class="w-full bg-yellow-600 text-white py-2 px-4 rounded hover:bg-yellow-700 transition"
        >
          Contact Administrator
        </button>
        <button 
          @click="logout"
          class="w-full bg-gray-600 text-white py-2 px-4 rounded hover:bg-gray-700 transition"
        >
          Logout
        </button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'InactiveAccount',
  methods: {
    contactAdmin() {
      window.location.href = 'mailto:admin@example.com?subject=Account Reactivation Request';
    },
    logout() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      this.$router.push('/login');
    }
  }
}
</script>