<template>
  <div class="wallet-section">
    <div class="wallet-header">
      <h2>My Wallet</h2>
      <p>Manage your balance and withdrawals</p>
    </div>

    <!-- Balance Overview -->
    <div class="balance-overview">
      <div class="balance-card">
        <div class="balance-icon">💰</div>
        <div class="balance-info">
          <h3>Available Balance</h3>
          <p class="balance-amount">₦{{ (userBalance || 0).toLocaleString() }}</p>
          <span class="balance-label">Current available funds</span>
        </div>
      </div>
      
      <div class="balance-actions">
        <button @click="showDepositModal = true" class="btn btn-primary">
          <i class="icon-deposit"></i> Deposit
        </button>
        <button 
          @click="showWithdrawModal = true" 
          class="btn btn-success"
          :disabled="userBalance < 1000"
        >
          <i class="icon-withdraw"></i> Withdraw
        </button>
      </div>
    </div>

    <!-- Quick Stats -->
    <div class="wallet-stats">
      <div class="stat-item">
        <div class="stat-value">₦{{ (totalEarnings || 0).toLocaleString() }}</div>
        <div class="stat-label">Total Earnings</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">₦{{ (totalWithdrawn || 0).toLocaleString() }}</div>
        <div class="stat-label">Total Withdrawn</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">{{ pendingWithdrawals || 0 }}</div>
        <div class="stat-label">Pending Withdrawals</div>
      </div>
    </div>

    <!-- Transactions History -->
    <div class="transactions-section">
      <h3>Recent Transactions</h3>
      
      <div v-if="loadingTransactions" class="loading">Loading transactions...</div>
      
      <div v-else-if="transactions.length === 0" class="no-transactions">
        <p>No transactions yet</p>
      </div>
      
      <div v-else class="transactions-list">
        <div 
          v-for="transaction in transactions" 
          :key="transaction._id" 
          class="transaction-item"
        >
          <div class="transaction-icon" :class="transaction.type">
            <i :class="getTransactionIcon(transaction.type)"></i>
          </div>
          
          <div class="transaction-details">
            <h4>{{ getTransactionDescription(transaction) }}</h4>
            <p class="transaction-date">{{ formatDate(transaction.createdAt) }}</p>
            <span class="transaction-reference">Ref: {{ transaction.reference }}</span>
          </div>
          
          <div class="transaction-amount" :class="getAmountClass(transaction)">
            {{ getAmountPrefix(transaction) }}₦{{ transaction.amount.toLocaleString() }}
          </div>
          
          <div class="transaction-status" :class="transaction.status">
            {{ transaction.status }}
          </div>
        </div>
      </div>
      
      <button @click="loadMoreTransactions" class="btn btn-outline" v-if="hasMoreTransactions">
        Load More
      </button>
    </div>

    <!-- Deposit Modal -->
    <div v-if="showDepositModal" class="modal-overlay" @click="showDepositModal = false">
      <div class="modal-content" @click.stop>
        <DepositForm 
          @deposit-success="handleDepositSuccess" 
          @cancel="showDepositModal = false" 
        />
      </div>
    </div>

    <!-- Withdraw Modal -->
    <div v-if="showWithdrawModal" class="modal-overlay" @click="showWithdrawModal = false">
      <div class="modal-content" @click.stop>
        <WithdrawForm 
          :balance="userBalance"
          @withdraw-success="handleWithdrawSuccess" 
          @cancel="showWithdrawModal = false" 
        />
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import { transactionService } from '../services/transactionService';
import DepositForm from './DepositForm.vue';
import WithdrawForm from './WithdrawForm.vue';

export default {
  name: 'Wallet',
  components: {
    DepositForm,
    WithdrawForm
  },
  setup() {
    const userBalance = ref(0);
    const totalEarnings = ref(0);
    const totalWithdrawn = ref(0);
    const pendingWithdrawals = ref(0);
    const transactions = ref([]);
    const loadingTransactions = ref(false);
    const showDepositModal = ref(false);
    const showWithdrawModal = ref(false);
    const currentPage = ref(1);
    const hasMoreTransactions = ref(true);

    const loadWalletData = async () => {
      try {
        // Load balance
        const balanceResponse = await transactionService.getBalance();
        userBalance.value = balanceResponse.data.balance;

        // Load transaction stats
        const statsResponse = await transactionService.getStats();
        totalEarnings.value = statsResponse.data.totalEarnings || 0;
        totalWithdrawn.value = statsResponse.data.totalWithdrawn || 0;
        pendingWithdrawals.value = statsResponse.data.pendingWithdrawals || 0;

        // Load transactions
        await loadTransactions();
      } catch (error) {
        console.error('Error loading wallet data:', error);
      }
    };

    const loadTransactions = async (page = 1) => {
      try {
        loadingTransactions.value = true;
        const response = await transactionService.getTransactions({ page });
        
        if (page === 1) {
          transactions.value = response.data.transactions;
        } else {
          transactions.value = [...transactions.value, ...response.data.transactions];
        }
        
        hasMoreTransactions.value = page < response.data.pagination.pages;
        currentPage.value = page;
      } catch (error) {
        console.error('Error loading transactions:', error);
      } finally {
        loadingTransactions.value = false;
      }
    };

    const loadMoreTransactions = () => {
      loadTransactions(currentPage.value + 1);
    };

    const handleDepositSuccess = (transaction) => {
      showDepositModal.value = false;
      loadWalletData();
      alert('Deposit initiated successfully!');
    };

    const handleWithdrawSuccess = (transaction) => {
      showWithdrawModal.value = false;
      loadWalletData();
      alert('Withdrawal request submitted successfully!');
    };

    const getTransactionIcon = (type) => {
      const icons = {
        deposit: 'icon-deposit',
        withdrawal: 'icon-withdraw',
        purchase: 'icon-purchase',
        sale: 'icon-sale',
        commission: 'icon-commission',
        refund: 'icon-refund'
      };
      return icons[type] || 'icon-transaction';
    };

    const getTransactionDescription = (transaction) => {
      const descriptions = {
        deposit: 'Wallet Deposit',
        withdrawal: 'Withdrawal Request',
        purchase: 'Product Purchase',
        sale: 'Product Sale',
        commission: 'Commission Earned',
        refund: 'Payment Refund'
      };
      
      return transaction.description || descriptions[transaction.type] || 'Transaction';
    };

    const getAmountClass = (transaction) => {
      if (transaction.type === 'withdrawal') return 'negative';
      if (['sale', 'commission', 'deposit'].includes(transaction.type)) return 'positive';
      return 'neutral';
    };

    const getAmountPrefix = (transaction) => {
      if (transaction.type === 'withdrawal') return '-';
      if (['sale', 'commission', 'deposit'].includes(transaction.type)) return '+';
      return '';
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
      loadWalletData();
    });

    return {
      userBalance,
      totalEarnings,
      totalWithdrawn,
      pendingWithdrawals,
      transactions,
      loadingTransactions,
      showDepositModal,
      showWithdrawModal,
      hasMoreTransactions,
      loadMoreTransactions,
      handleDepositSuccess,
      handleWithdrawSuccess,
      getTransactionIcon,
      getTransactionDescription,
      getAmountClass,
      getAmountPrefix,
      formatDate
    };
  }
}
</script>

<style scoped>
.wallet-section {
  max-width: 1000px;
  margin: 0 auto;
  padding: 20px;
}

.wallet-header {
  text-align: center;
  margin-bottom: 30px;
}

.wallet-header h2 {
  color: #2c3e50;
  margin-bottom: 8px;
}

.wallet-header p {
  color: #7f8c8d;
  font-size: 1.1rem;
}

.balance-overview {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.1);
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 20px;
}

.balance-card {
  display: flex;
  align-items: center;
  gap: 20px;
}

.balance-icon {
  font-size: 3rem;
  opacity: 0.8;
}

.balance-info h3 {
  color: #7f8c8d;
  font-size: 1rem;
  margin: 0 0 8px 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.balance-amount {
  font-size: 2.5rem;
  font-weight: bold;
  color: #27ae60;
  margin: 0 0 5px 0;
}

.balance-label {
  color: #7f8c8d;
  font-size: 0.9rem;
}

.balance-actions {
  display: flex;
  gap: 15px;
}

.wallet-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-item {
  background: white;
  padding: 25px;
  border-radius: 10px;
  text-align: center;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.stat-value {
  font-size: 1.8rem;
  font-weight: bold;
  color: #2c3e50;
  margin-bottom: 8px;
}

.stat-label {
  color: #7f8c8d;
  font-size: 0.9rem;
}

.transactions-section {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.transactions-section h3 {
  margin: 0 0 20px 0;
  color: #2c3e50;
}

.loading, .no-transactions {
  text-align: center;
  padding: 40px;
  color: #7f8c8d;
}

.transactions-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 20px;
}

.transaction-item {
  display: flex;
  align-items: center;
  gap: 15px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.transaction-item:hover {
  background: #e9ecef;
  transform: translateX(5px);
}

.transaction-icon {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
}

.transaction-icon.deposit {
  background: #d4edda;
  color: #155724;
}

.transaction-icon.withdrawal {
  background: #f8d7da;
  color: #721c24;
}

.transaction-icon.purchase {
  background: #d1ecf1;
  color: #0c5460;
}

.transaction-icon.sale {
  background: #d4edda;
  color: #155724;
}

.transaction-icon.commission {
  background: #fff3cd;
  color: #856404;
}

.transaction-icon.refund {
  background: #e2e3e5;
  color: #383d41;
}

.transaction-details {
  flex: 1;
}

.transaction-details h4 {
  margin: 0 0 5px 0;
  color: #2c3e50;
  font-size: 1rem;
}

.transaction-date {
  margin: 0 0 5px 0;
  color: #7f8c8d;
  font-size: 0.85rem;
}

.transaction-reference {
  color: #7f8c8d;
  font-size: 0.8rem;
  font-family: monospace;
}

.transaction-amount {
  font-size: 1.2rem;
  font-weight: bold;
  min-width: 120px;
  text-align: right;
}

.transaction-amount.positive {
  color: #27ae60;
}

.transaction-amount.negative {
  color: #e74c3c;
}

.transaction-amount.neutral {
  color: #7f8c8d;
}

.transaction-status {
  padding: 6px 12px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: bold;
  text-transform: capitalize;
  min-width: 100px;
  text-align: center;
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

.transaction-status.cancelled {
  background: #e2e3e5;
  color: #383d41;
}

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
  padding: 20px;
}

.modal-content {
  background: white;
  border-radius: 12px;
  max-width: 500px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
}

/* Icons */
.icon-deposit::before { content: "💰"; }
.icon-withdraw::before { content: "💸"; }
.icon-purchase::before { content: "🛒"; }
.icon-sale::before { content: "💵"; }
.icon-commission::before { content: "📊"; }
.icon-refund::before { content: "↩️"; }
.icon-transaction::before { content: "💳"; }

/* Responsive Design */
@media (max-width: 768px) {
  .balance-overview {
    flex-direction: column;
    text-align: center;
  }
  
  .balance-card {
    flex-direction: column;
    text-align: center;
  }
  
  .balance-actions {
    justify-content: center;
  }
  
  .transaction-item {
    flex-direction: column;
    text-align: center;
    gap: 10px;
  }
  
  .transaction-details {
    text-align: center;
  }
  
  .transaction-amount {
    text-align: center;
  }
}

@media (max-width: 480px) {
  .wallet-stats {
    grid-template-columns: 1fr;
  }
  
  .balance-amount {
    font-size: 2rem;
  }
}
</style>