<template>
  <div class="container mx-auto px-4 py-8 text-center">
    <div class="max-w-md mx-auto bg-red-50 border border-red-200 rounded-lg p-6">
      <div class="text-red-600 mb-4">
        <svg class="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"></path>
        </svg>
      </div>
      <h1 class="text-2xl font-bold text-red-700 mb-4">Account Banned</h1>
      <p class="text-red-600 mb-6">
        Your account has been permanently banned due to violations of our terms of service.
        Please contact support if you believe this is a mistake.
      </p>
      <div class="space-y-3">
        <button 
          @click="contactSupport"
          class="w-full bg-red-600 text-white py-2 px-4 rounded hover:bg-red-700 transition"
        >
          Contact Support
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
  name: 'BannedAccount',
  methods: {
    contactSupport() {
      window.location.href = 'mailto:support@example.com?subject=Account Ban Appeal';
    },
    logout() {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      this.$router.push('/login');
    }
  }
}
</script>