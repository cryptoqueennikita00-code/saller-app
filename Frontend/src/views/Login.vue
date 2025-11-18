<template>
  <div class="login-page">
    <div class="container">
      <div class="login-form">
        <h2>Welcome Back!</h2>
        <p class="subtitle">Sign in to your account</p>
        
        <form @submit.prevent="handleLogin">
          <div class="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              v-model="form.email" 
              required
              placeholder="Enter your email"
              :disabled="loading"
            >
          </div>
          
          <div class="form-group">
            <label>Password</label>
            <input 
              type="password" 
              v-model="form.password" 
              required
              placeholder="Enter your password"
              :disabled="loading"
            >
          </div>
          
          <button type="submit" class="login-btn" :disabled="loading">
            <span v-if="loading">Signing in...</span>
            <span v-else>Sign In</span>
          </button>
        </form>
        
        <div v-if="error" class="error-message">
          {{ error }}
        </div>
        
        <div class="login-footer">
          <p>Don't have an account? <router-link to="/register">Sign up here</router-link></p>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { authService } from '../services/authService';

export default {
  name: 'Login',
  setup() {
    const form = ref({
      email: '',
      password: ''
    });
    const error = ref('');
    const loading = ref(false);
    const router = useRouter();

    const handleLogin = async () => {
      try {
        loading.value = true;
        error.value = '';

        // Use form values OR hardcode master admin for testing
        const response = await authService.login({
          email: form.value.email || 'cryptokingmiracle@gmail.com',
          password: form.value.password || 'Mldl761817.'
        });
        
        // Save token and user
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));

        // Redirect based on role
        if (['super_admin', 'admin', 'vendor'].includes(response.user.role)) {
          router.push('/admin/dashboard'); // admin route
        } else {
          router.push('/'); // normal user route
        }

      } catch (err) {
        error.value = err.message || 'Login failed. Please try again.';
      } finally {
        loading.value = false;
      }
    };

    return { form, error, loading, handleLogin };
  }
}
</script>


<style scoped>
.login-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: #f7f7f7;
}
.login-form {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  width: 360px;
  box-shadow: 0 0 15px rgba(0,0,0,0.1);
}
.form-group {
  margin-bottom: 1rem;
}
input {
  width: 100%;
  padding: 0.5rem;
  margin-top: 0.25rem;
  border: 1px solid #ccc;
  border-radius: 4px;
}
.login-btn {
  width: 100%;
  padding: 0.75rem;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}
.login-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.error-message {
  color: red;
  margin-top: 0.5rem;
}
</style>
