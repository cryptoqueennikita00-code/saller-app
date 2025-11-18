<template>
  <div class="wallet-page">
    <div class="container">
      <!-- Header -->
      <div class="wallet-header">
        <h1>My Wallet</h1>
        <div class="balance-card">
          <div class="balance-info">
            <div class="balance-label">Available Balance</div>
            <div class="balance-amount">₦{{ userBalance.toLocaleString() }}</div>
            <div class="balance-subtext">≈ ₦{{ (userBalance / 1400).toFixed(2) }} USD</div>
          </div>
          <div class="balance-actions">
            <button @click="showDepositModal = true" class="btn btn-primary">Deposit</button>
            <button @click="showWithdrawModal = true" class="btn btn-secondary">Withdraw</button>
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="quick-actions">
        <h2>Quick Actions</h2>
        <div class="actions-grid">
          <div class="action-card" @click="showDepositModal = true">
            <div class="action-icon">💰</div>
            <h3>Deposit Money</h3>
            <p>Add funds to your wallet</p>
          </div>
          <div class="action-card" @click="showWithdrawModal = true">
            <div class="action-icon">💸</div>
            <h3>Withdraw Funds</h3>
            <p>Transfer to your bank account</p>
          </div>
          <router-link to="/orders" class="action-card">
            <div class="action-icon">🛒</div>
            <h3>My Orders</h3>
            <p>View order history</p>
          </router-link>
          <div class="action-card" @click="loadTransactions">
            <div class="action-icon">📊</div>
            <h3>Transaction History</h3>
            <p>View all transactions</p>
          </div>
        </div>
      </div>

      <!-- Transaction History -->
      <div class="transaction-history">
        <h2>Recent Transactions</h2>
        <div class="transaction-list">
          <div v-if="loading" class="loading">Loading transactions...</div>
          <div v-else-if="transactions.length === 0" class="no-transactions">
            <p>No transactions yet</p>
          </div>
          <div v-else class="transactions">
            <div 
              v-for="transaction in transactions" 
              :key="transaction._id" 
              class="transaction-item"
            >
              <div class="transaction-icon">
                <span v-if="transaction.type === 'deposit'">💰</span>
                <span v-else-if="transaction.type === 'withdrawal'">💸</span>
                <span v-else-if="transaction.type === 'payment'">🛒</span>
                <span v-else>📊</span>
              </div>
              <div class="transaction-details">
                <h4>{{ getTransactionDescription(transaction) }}</h4>
                <p class="transaction-date">{{ formatDate(transaction.createdAt) }}</p>
                <p class="transaction-reference">Ref: {{ transaction.reference }}</p>
              </div>
              <div class="transaction-amount" :class="getAmountClass(transaction)">
                {{ getAmountPrefix(transaction) }}₦{{ Math.abs(transaction.amount).toLocaleString() }}
              </div>
              <div class="transaction-status" :class="transaction.status">
                {{ transaction.status }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Deposit Modal -->
    <div v-if="showDepositModal" class="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <h3>Deposit Funds</h3>
          <button @click="showDepositModal = false" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="processDeposit">
            <div class="form-group">
              <label>Amount (₦)</label>
              <input 
                type="number" 
                v-model="depositAmount" 
                required 
                min="100"
                placeholder="Enter amount"
              >
            </div>
            <div class="form-group">
              <label>Payment Method</label>
              <select v-model="depositMethod" required>
                <option value="">Select payment method</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Credit/Debit Card</option>
                <option value="ussd">USSD</option>
                <option value="wallet">Mobile Wallet</option>
              </select>
            </div>
            <div class="form-actions">
              <button type="button" @click="showDepositModal = false" class="btn btn-secondary">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="processing">
                {{ processing ? 'Processing...' : 'Deposit' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Withdrawal Modal -->
    <div v-if="showWithdrawModal" class="modal-overlay">
      <div class="modal">
        <div class="modal-header">
          <h3>Withdraw Funds</h3>
          <button @click="showWithdrawModal = false" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <form @submit.prevent="processWithdrawal">
            <div class="form-group">
              <label>Amount (₦)</label>
              <input 
                type="number" 
                v-model="withdrawAmount" 
                required 
                min="100"
                :max="userBalance"
                placeholder="Enter amount"
              >
              <div class="balance-info">Available: ₦{{ userBalance.toLocaleString() }}</div>
            </div>
            <div class="form-group">
              <label>Bank Name</label>
              <input 
                type="text" 
                v-model="bankDetails.bankName" 
                required 
                placeholder="Enter bank name"
              >
            </div>
            <div class="form-group">
              <label>Account Number</label>
              <input 
                type="text" 
                v-model="bankDetails.accountNumber" 
                required 
                placeholder="Enter account number"
              >
            </div>
            <div class="form-group">
              <label>Account Name</label>
              <input 
                type="text" 
                v-model="bankDetails.accountName" 
                required 
                placeholder="Enter account name"
              >
            </div>
            <div class="form-actions">
              <button type="button" @click="showWithdrawModal = false" class="btn btn-secondary">Cancel</button>
              <button type="submit" class="btn btn-primary" :disabled="processing">
                {{ processing ? 'Processing...' : 'Withdraw' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';

export default {
  name: 'Wallet',
  setup() {
    const userBalance = ref(0);
    const transactions = ref([]);
    const loading = ref(false);
    const processing = ref(false);
    const showDepositModal = ref(false);
    const showWithdrawModal = ref(false);
    const depositAmount = ref('');
    const withdrawAmount = ref('');
    const depositMethod = ref('');
    const bankDetails = ref({
      bankName: '',
      accountNumber: '',
      accountName: ''
    });
    const router = useRouter();

    const loadUserBalance = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/auth/me');
        userBalance.value = response.data.user.balance || 0;
      } catch (error) {
        console.error('Error loading balance:', error);
      }
    };

    const loadTransactions = async () => {
      try {
        loading.value = true;
        const response = await axios.get('http://localhost:5000/api/transactions/history');
        transactions.value = response.data.transactions;
      } catch (error) {
        console.error('Error loading transactions:', error);
      } finally {
        loading.value = false;
      }
    };

    const processDeposit = async () => {
      try {
        processing.value = true;
        await axios.post('http://localhost:5000/api/transactions/deposit', {
          amount: parseFloat(depositAmount.value),
          paymentMethod: depositMethod.value
        });
        
        alert('Deposit successful!');
        showDepositModal.value = false;
        depositAmount.value = '';
        depositMethod.value = '';
        await loadUserBalance();
        await loadTransactions();
      } catch (error) {
        alert(error.response?.data?.message || 'Deposit failed');
      } finally {
        processing.value = false;
      }
    };

    const processWithdrawal = async () => {
      try {
        processing.value = true;
        await axios.post('http://localhost:5000/api/transactions/withdraw', {
          amount: parseFloat(withdrawAmount.value),
          bankDetails: bankDetails.value
        });
        
        alert('Withdrawal request submitted successfully!');
        showWithdrawModal.value = false;
        withdrawAmount.value = '';
        bankDetails.value = { bankName: '', accountNumber: '', accountName: '' };
        await loadUserBalance();
        await loadTransactions();
      } catch (error) {
        alert(error.response?.data?.message || 'Withdrawal failed');
      } finally {
        processing.value = false;
      }
    };

    const getTransactionDescription = (transaction) => {
      const descriptions = {
        deposit: 'Wallet Deposit',
        withdrawal: 'Withdrawal Request',
        payment: 'Payment for Order',
        refund: 'Refund',
        commission: 'Commission Earned'
      };
      return transaction.description || descriptions[transaction.type] || 'Transaction';
    };

    const getAmountPrefix = (transaction) => {
      return transaction.type === 'withdrawal' ? '-' : '+';
    };

    const getAmountClass = (transaction) => {
      return transaction.type === 'withdrawal' ? 'negative' : 'positive';
    };

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    };

    onMounted(() => {
      loadUserBalance();
      loadTransactions();
    });

    return {
      userBalance,
      transactions,
      loading,
      processing,
      showDepositModal,
      showWithdrawModal,
      depositAmount,
      withdrawAmount,
      depositMethod,
      bankDetails,
      loadTransactions,
      processDeposit,
      processWithdrawal,
      getTransactionDescription,
      getAmountPrefix,
      getAmountClass,
      formatDate
    };
  }
}
</script>

<style scoped>
.wallet-page {
  padding: 2rem 0;
  background: #f8f9fa;
  min-height: 100vh;
}

.wallet-header {
  margin-bottom: 2rem;
}

.wallet-header h1 {
  color: #2c3e50;
  margin-bottom: 1.5rem;
}

.balance-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 2rem;
  border-radius: 15px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
}

.balance-info .balance-label {
  font-size: 0.9rem;
  opacity: 0.9;
  margin-bottom: 0.5rem;
}

.balance-amount {
  font-size: 2.5rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.balance-subtext {
  font-size: 0.8rem;
  opacity: 0.8;
}

.balance-actions {
  display: flex;
  gap: 1rem;
}

.quick-actions {
  margin-bottom: 3rem;
}

.quick-actions h2 {
  color: #2c3e50;
  margin-bottom: 1.5rem;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1.5rem;
}

.action-card {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  text-decoration: none;
  color: inherit;
}

.action-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.15);
}

.action-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.action-card h3 {
  color: #2c3e50;
  margin-bottom: 0.5rem;
}

.action-card p {
  color: #7f8c8d;
  font-size: 0.9rem;
}

.transaction-history h2 {
  color: #2c3e50;
  margin-bottom: 1.5rem;
}

.transaction-list {
  background: white;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.loading, .no-transactions {
  padding: 3rem;
  text-align: center;
  color: #7f8c8d;
}

.transaction-item {
  display: grid;
  grid-template-columns: auto 1fr auto auto;
  gap: 1rem;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #f0f0f0;
  transition: background-color 0.3s ease;
}

.transaction-item:hover {
  background-color: #f8f9fa;
}

.transaction-item:last-child {
  border-bottom: none;
}

.transaction-icon {
  font-size: 1.5rem;
  width: 40px;
  height: 40px;
  background: #f8f9fa;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.transaction-details h4 {
  color: #2c3e50;
  margin-bottom: 0.25rem;
}

.transaction-date {
  color: #7f8c8d;
  font-size: 0.8rem;
  margin-bottom: 0.25rem;
}

.transaction-reference {
  color: #95a5a6;
  font-size: 0.7rem;
}

.transaction-amount {
  font-weight: bold;
  font-size: 1.1rem;
}

.transaction-amount.positive {
  color: #27ae60;
}

.transaction-amount.negative {
  color: #e74c3c;
}

.transaction-status {
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.transaction-status.completed {
  background: #d4edda;
  color: #155724;
}

.transaction-status.pending {
  background: #fff3cd;
  color: #856404;
}

.transaction-status.failed {
  background: #f8d7da;
  color: #721c24;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal {
  background: white;
  border-radius: 10px;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #e0e0e0;
}

.modal-header h3 {
  margin: 0;
  color: #2c3e50;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #7f8c8d;
}

.modal-body {
  padding: 1.5rem;
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 600;
  color: #2c3e50;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 0.75rem;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  font-size: 1rem;
  transition: border-color 0.3s ease;
}

.form-group input:focus,
.form-group select:focus {
  outline: none;
  border-color: #3498db;
}

.balance-info {
  font-size: 0.8rem;
  color: #7f8c8d;
  margin-top: 0.25rem;
}

.form-actions {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  margin-top: 2rem;
}

@media (max-width: 768px) {
  .balance-card {
    flex-direction: column;
    gap: 1.5rem;
    text-align: center;
  }
  
  .balance-actions {
    width: 100%;
    justify-content: center;
  }
  
  .transaction-item {
    grid-template-columns: 1fr;
    text-align: center;
    gap: 0.5rem;
  }
  
  .actions-grid {
    grid-template-columns: 1fr;
  }
  
  .form-actions {
    flex-direction: column;
  }
}
</style>