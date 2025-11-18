<template>
  <div class="admin-verification">
    <div class="verification-modal">
      <div class="modal-header">
        <h2>🔐 Admin Security Verification</h2>
        <p>Additional authentication required for staff management</p>
      </div>
      
      <form @submit.prevent="verifyAdmin" class="verification-form">
        <div class="form-group">
          <label>Admin Email</label>
          <input 
            type="email" 
            v-model="credentials.email" 
            required
            placeholder="Enter admin email"
            class="form-input"
            :class="{ 'error': error }"
          >
        </div>
        
        <div class="form-group">
          <label>Security Password</label>
          <input 
            type="password" 
            v-model="credentials.password" 
            required
            placeholder="Enter security password"
            class="form-input"
            :class="{ 'error': error }"
          >
        </div>

        <div class="security-notice">
          <div class="notice-icon">⚠️</div>
          <div class="notice-text">
            <strong>Security Notice:</strong> This area requires additional verification to manage staff accounts.
          </div>
        </div>

        <div v-if="error" class="error-message">
          ❌ {{ error }}
        </div>

        <div v-if="success" class="success-message">
          ✅ {{ success }}
        </div>

        <div class="form-actions">
          <button 
            type="button" 
            @click="cancelVerification" 
            class="btn btn-secondary"
          >
            Cancel
          </button>
          <button 
            type="submit" 
            :disabled="loading" 
            class="btn btn-primary"
          >
            <span v-if="loading">Verifying...</span>
            <span v-else>Verify & Continue</span>
          </button>
        </div>
      </form>

      <!-- Security Instructions (Hidden by default) -->
      <div class="security-instructions" v-if="showInstructions">
        <h4>Authorized Admin Credentials:</h4>
        <div class="credentials-info">
          <p><strong>Email:</strong> miracle@gmail.com</p>
          <p><strong>Password:</strong> 761817m</p>
        </div>
        <p class="instruction-note">
          Only authorized administrators with these credentials can access staff management.
        </p>
      </div>

      <button 
        @click="toggleInstructions" 
        class="help-btn"
      >
        {{ showInstructions ? 'Hide Instructions' : 'Need Help?' }}
      </button>
    </div>
  </div>
</template>

<script>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

export default {
  name: 'AdminVerification',
  emits: ['verified', 'cancel'],
  setup(props, { emit }) {
    const credentials = ref({
      email: '',
      password: ''
    });
    const loading = ref(false);
    const error = ref('');
    const success = ref('');
    const showInstructions = ref(false);
    const router = useRouter();

    // Authorized admin credentials
    const AUTHORIZED_ADMINS = [
      {
        email: 'miracle@gmail.com',
        password: '761817m',
        name: 'System Administrator'
      },
      {
        email: 'cryptokingmiracle@gmail.com',
        password: 'Mldl761817.',
        name: 'Master Administrator'
      }
    ];

    const verifyAdmin = async () => {
      try {
        loading.value = true;
        error.value = '';
        success.value = '';

        // Trim and lowercase the email for comparison
        const email = credentials.value.email.trim().toLowerCase();
        const password = credentials.value.password;

        console.log('Verifying admin:', { email, password });

        // Check against authorized admins
        const authorizedAdmin = AUTHORIZED_ADMINS.find(
          admin => admin.email.toLowerCase() === email && admin.password === password
        );

        if (!authorizedAdmin) {
          error.value = 'Invalid admin credentials. Access denied.';
          console.log('Verification failed: Invalid credentials');
          return;
        }

        console.log('Admin verified successfully:', authorizedAdmin.name);

        // Store verification in session storage
        sessionStorage.setItem('adminVerified', 'true');
        sessionStorage.setItem('verifiedAdmin', JSON.stringify(authorizedAdmin));
        
        // Show success message
        success.value = `Verification successful! Welcome ${authorizedAdmin.name}`;
        
        // Wait a moment to show success message
        setTimeout(() => {
          // Emit verified event
          emit('verified', authorizedAdmin);
          console.log('Emitted verified event');
        }, 1000);
        
      } catch (err) {
        error.value = 'Verification failed. Please try again.';
        console.error('Admin verification error:', err);
      } finally {
        loading.value = false;
      }
    };

    const cancelVerification = () => {
      console.log('Admin verification cancelled');
      emit('cancel');
      router.back();
    };

    const toggleInstructions = () => {
      showInstructions.value = !showInstructions.value;
    };

    return {
      credentials,
      loading,
      error,
      success,
      showInstructions,
      verifyAdmin,
      cancelVerification,
      toggleInstructions
    };
  }
}
</script>

<style scoped>
.admin-verification {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  padding: 1rem;
}

.verification-modal {
  background: white;
  border-radius: 12px;
  padding: 2rem;
  max-width: 450px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  text-align: center;
  margin-bottom: 2rem;
}

.modal-header h2 {
  color: #2c3e50;
  margin-bottom: 0.5rem;
  font-size: 1.5rem;
}

.modal-header p {
  color: #7f8c8d;
  font-size: 0.9rem;
}

.verification-form {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.form-group {
  display: flex;
  flex-direction: column;
}

.form-group label {
  font-weight: 600;
  color: #2c3e50;
  margin-bottom: 0.5rem;
  font-size: 0.9rem;
}

.form-input {
  padding: 0.75rem 1rem;
  border: 2px solid #e1e8ed;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.3s ease;
}

.form-input:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
}

.form-input.error {
  border-color: #e74c3c;
}

.security-notice {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 1rem;
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  color: #856404;
}

.notice-icon {
  font-size: 1.2rem;
  flex-shrink: 0;
}

.notice-text {
  font-size: 0.85rem;
  line-height: 1.4;
}

.error-message {
  background: #f8d7da;
  color: #721c24;
  padding: 0.75rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
  border: 1px solid #f5c6cb;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.success-message {
  background: #d4edda;
  color: #155724;
  padding: 0.75rem 1rem;
  border-radius: 6px;
  font-size: 0.9rem;
  border: 1px solid #c3e6cb;
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
}

.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: 6px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  font-size: 0.9rem;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background: #3498db;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background: #2980b9;
  transform: translateY(-1px);
}

.btn-secondary {
  background: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background: #7f8c8d;
}

.security-instructions {
  margin-top: 1.5rem;
  padding: 1rem;
  background: #f8f9fa;
  border-radius: 8px;
  border-left: 4px solid #3498db;
}

.security-instructions h4 {
  color: #2c3e50;
  margin-bottom: 0.75rem;
  font-size: 1rem;
}

.credentials-info {
  background: white;
  padding: 1rem;
  border-radius: 6px;
  margin-bottom: 0.75rem;
}

.credentials-info p {
  margin: 0.5rem 0;
  font-family: 'Courier New', monospace;
  font-size: 0.9rem;
}

.instruction-note {
  color: #7f8c8d;
  font-size: 0.8rem;
  font-style: italic;
  margin: 0;
}

.help-btn {
  width: 100%;
  background: none;
  border: 1px solid #e1e8ed;
  color: #3498db;
  padding: 0.5rem;
  border-radius: 6px;
  cursor: pointer;
  margin-top: 1rem;
  font-size: 0.8rem;
  transition: all 0.3s ease;
}

.help-btn:hover {
  background: #f8f9fa;
}

@media (max-width: 480px) {
  .verification-modal {
    padding: 1.5rem;
  }
  
  .form-actions {
    flex-direction: column;
  }
  
  .btn {
    width: 100%;
  }
}
</style>