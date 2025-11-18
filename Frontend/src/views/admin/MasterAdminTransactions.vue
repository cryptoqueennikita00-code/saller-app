<template>
  <div class="master-admin-transactions">
    <div class="admin-header">
      <div class="container">
        <h1>Transaction Management</h1>
        <p>Monitor and manage all financial transactions</p>
      </div>
    </div>

    <div class="container">
      <!-- Stats Overview -->
      <div class="stats-section">
        <h2>Financial Overview</h2>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">💰</div>
            <div class="stat-content">
              <h3>Total Deposits</h3>
              <p class="stat-value">₦{{ (stats.totalDeposits || 0).toLocaleString() }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">💸</div>
            <div class="stat-content">
              <h3>Total Withdrawals</h3>
              <p class="stat-value">₦{{ (stats.totalWithdrawals || 0).toLocaleString() }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">⏳</div>
            <div class="stat-content">
              <h3>Pending Withdrawals</h3>
              <p class="stat-value">{{ stats.pendingWithdrawals || 0 }}</p>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon">📊</div>
            <div class="stat-content">
              <h3>Total Transactions</h3>
              <p class="stat-value">{{ stats.totalTransactions || 0 }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Filters -->
      <div class="filters-section">
        <div class="search-filter">
          <input 
            type="text" 
            v-model="searchQuery" 
            placeholder="Search by reference or description..."
            class="search-input"
          >
          <select v-model="typeFilter" class="filter-select">
            <option value="">All Types</option>
            <option value="deposit">Deposit</option>
            <option value="withdrawal">Withdrawal</option>
            <option value="payment">Payment</option>
            <option value="refund">Refund</option>
            <option value="commission">Commission</option>
          </select>
          <select v-model="statusFilter" class="filter-select">
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button @click="loadTransactions" class="btn btn-primary">Search</button>
          <button @click="clearFilters" class="btn btn-secondary">Clear</button>
        </div>
      </div>

      <!-- Transactions Table -->
      <div class="transactions-section">
        <div class="section-header">
          <h2>Transactions</h2>
          <div class="header-actions">
            <button @click="exportTransactions" class="btn btn-secondary">Export CSV</button>
          </div>
        </div>

        <div v-if="loading" class="loading">Loading transactions...</div>
        
        <div v-else-if="transactions.length === 0" class="no-transactions">
          <p>No transactions found matching your criteria.</p>
        </div>

        <div v-else class="transactions-table-container">
          <div class="table-responsive">
            <table class="transactions-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>User</th>
                  <th>Type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="transaction in transactions" :key="transaction._id">
                  <td class="transaction-info">
                    <div class="transaction-reference">
                      <strong>{{ transaction.reference }}</strong>
                    </div>
                    <div class="transaction-description">
                      {{ transaction.description }}
                    </div>
                  </td>
                  <td class="user-info">
                    <div class="user-name">{{ transaction.user?.name }}</div>
                    <div class="user-email">{{ transaction.user?.email }}</div>
                  </td>
                  <td>
                    <span class="transaction-type" :class="transaction.type">
                      {{ transaction.type }}
                    </span>
                  </td>
                  <td>
                    <div class="transaction-amount" :class="getAmountClass(transaction)">
                      {{ getAmountPrefix(transaction) }}₦{{ Math.abs(transaction.amount).toLocaleString() }}
                    </div>
                  </td>
                  <td>
                    <span class="transaction-status" :class="transaction.status">
                      {{ transaction.status }}
                    </span>
                  </td>
                  <td>
                    <div class="transaction-date">{{ formatDate(transaction.createdAt) }}</div>
                  </td>
                  <td>
                    <div class="transaction-actions">
                      <button @click="viewTransactionDetails(transaction)" 
                              class="btn-action view" 
                              title="View Details">
                        👁️
                      </button>
                      <button v-if="transaction.type === 'withdrawal' && transaction.status === 'pending'"
                              @click="processWithdrawal(transaction, 'completed')" 
                              class="btn-action approve" 
                              title="Approve">
                        ✅
                      </button>
                      <button v-if="transaction.type === 'withdrawal' && transaction.status === 'pending'"
                              @click="processWithdrawal(transaction, 'cancelled')" 
                              class="btn-action reject" 
                              title="Reject">
                        ❌
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Pagination -->
          <div class="pagination">
            <button @click="prevPage" :disabled="currentPage === 1" class="pagination-btn">
              Previous
            </button>
            <span class="pagination-info">
              Page {{ currentPage }} of {{ totalPages }}
            </span>
            <button @click="nextPage" :disabled="currentPage === totalPages" class="pagination-btn">
              Next
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Transaction Details Modal -->
    <div v-if="selectedTransaction" class="modal-overlay">
      <div class="modal large-modal">
        <div class="modal-header">
          <h3>Transaction Details - {{ selectedTransaction.reference }}</h3>
          <button @click="selectedTransaction = null" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <div class="transaction-detail-grid">
            <div class="detail-section">
              <h4>Transaction Information</h4>
              <div class="detail-item">
                <label>Reference:</label>
                <span>{{ selectedTransaction.reference }}</span>
              </div>
              <div class="detail-item">
                <label>Type:</label>
                <span class="transaction-type" :class="selectedTransaction.type">
                  {{ selectedTransaction.type }}
                </span>
              </div>
              <div class="detail-item">
                <label>Amount:</label>
                <span class="transaction-amount" :class="getAmountClass(selectedTransaction)">
                  {{ getAmountPrefix(selectedTransaction) }}₦{{ Math.abs(selectedTransaction.amount).toLocaleString() }}
                </span>
              </div>
              <div class="detail-item">
                <label>Status:</label>
                <span class="transaction-status" :class="selectedTransaction.status">
                  {{ selectedTransaction.status }}
                </span>
              </div>
            </div>

            <div class="detail-section">
              <h4>User Information</h4>
              <div class="detail-item">
                <label>Name:</label>
                <span>{{ selectedTransaction.user?.name }}</span>
              </div>
              <div class="detail-item">
                <label>Email:</label>
                <span>{{ selectedTransaction.user?.email }}</span>
              </div>
              <div class="detail-item">
                <label>Role:</label>
                <span class="user-role" :class="selectedTransaction.user?.role">
                  {{ selectedTransaction.user?.role }}
                </span>
              </div>
            </div>

            <div class="detail-section full-width">
              <h4>Additional Information</h4>
              <div class="detail-item">
                <label>Description:</label>
                <span>{{ selectedTransaction.description }}</span>
              </div>
              <div class="detail-item">
                <label>Created:</label>
                <span>{{ formatDate(selectedTransaction.createdAt) }}</span>
              </div>
              <div v-if="selectedTransaction.processedBy" class="detail-item">
                <label>Processed By:</label>
                <span>{{ selectedTransaction.processedBy?.name }}</span>
              </div>
              <div v-if="selectedTransaction.processedAt" class="detail-item">
                <label>Processed At:</label>
                <span>{{ formatDate(selectedTransaction.processedAt) }}</span>
              </div>
            </div>

            <div class="detail-section full-width" v-if="selectedTransaction.metadata">
              <h4>Metadata</h4>
              <pre class="metadata">{{ JSON.stringify(selectedTransaction.metadata, null, 2) }}</pre>
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button @click="selectedTransaction = null" class="btn btn-secondary">Close</button>
          <button v-if="selectedTransaction.type === 'withdrawal' && selectedTransaction.status === 'pending'"
                  @click="processWithdrawal(selectedTransaction, 'completed')" 
                  class="btn btn-success">
            Approve Withdrawal
          </button>
          <button v-if="selectedTransaction.type === 'withdrawal' && selectedTransaction.status === 'pending'"
                  @click="processWithdrawal(selectedTransaction, 'cancelled')" 
                  class="btn btn-danger">
            Reject Withdrawal
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue';
import axios from 'axios';

export default {
  name: 'MasterAdminTransactions',
  setup() {
    const transactions = ref([]);
    const stats = ref({});
    const loading = ref(false);
    const searchQuery = ref('');
    const typeFilter = ref('');
    const statusFilter = ref('');
    const currentPage = ref(1);
    const totalPages = ref(1);
    const selectedTransaction = ref(null);

    const loadTransactions = async () => {
      try {
        loading.value = true;
        const params = {
          page: currentPage.value,
          limit: 20,
          type: typeFilter.value,
          status: statusFilter.value
        };

        const response = await axios.get('http://localhost:5000/api/master-admin/transactions', { params });
        transactions.value = response.data.data.transactions;
        totalPages.value = response.data.data.pagination.pages;
        
        // Calculate stats
        calculateStats(transactions.value);
      } catch (error) {
        console.error('Error loading transactions:', error);
        alert('Failed to load transactions');
      } finally {
        loading.value = false;
      }
    };

    const calculateStats = (transactionList) => {
      stats.value = {
        totalTransactions: transactionList.length,
        totalDeposits: transactionList
          .filter(t => t.type === 'deposit' && t.status === 'completed')
          .reduce((sum, t) => sum + t.amount, 0),
        totalWithdrawals: transactionList
          .filter(t => t.type === 'withdrawal' && t.status === 'completed')
          .reduce((sum, t) => sum + t.amount, 0),
        pendingWithdrawals: transactionList
          .filter(t => t.type === 'withdrawal' && t.status === 'pending').length
      };
    };

    const clearFilters = () => {
      searchQuery.value = '';
      typeFilter.value = '';
      statusFilter.value = '';
      currentPage.value = 1;
      loadTransactions();
    };

    const getAmountPrefix = (transaction) => {
      return transaction.type === 'withdrawal' ? '-' : '+';
    };

    const getAmountClass = (transaction) => {
      return transaction.type === 'withdrawal' ? 'negative' : 'positive';
    };

    const processWithdrawal = async (transaction, status) => {
      try {
        await axios.post(`http://localhost:5000/api/master-admin/withdrawals/${transaction._id}/process`, {
          status,
          notes: `Withdrawal ${status} by master admin`
        });
        
        alert(`Withdrawal ${status} successfully`);
        await loadTransactions();
        if (selectedTransaction.value && selectedTransaction.value._id === transaction._id) {
          selectedTransaction.value = null;
        }
      } catch (error) {
        alert('Failed to process withdrawal');
      }
    };

    const viewTransactionDetails = (transaction) => {
      selectedTransaction.value = transaction;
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

    const exportTransactions = () => {
      const headers = ['Reference', 'User', 'Type', 'Amount', 'Status', 'Date', 'Description'];
      const csvData = transactions.value.map(transaction => [
        transaction.reference,
        transaction.user?.name,
        transaction.type,
        transaction.amount,
        transaction.status,
        formatDate(transaction.createdAt),
        transaction.description
      ]);
      
      const csvContent = [headers, ...csvData]
        .map(row => row.map(field => `"${field}"`).join(','))
        .join('\n');
      
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'transactions.csv';
      a.click();
      window.URL.revokeObjectURL(url);
    };

    const nextPage = () => {
      if (currentPage.value < totalPages.value) {
        currentPage.value++;
        loadTransactions();
      }
    };

    const prevPage = () => {
      if (currentPage.value > 1) {
        currentPage.value--;
        loadTransactions();
      }
    };

    onMounted(() => {
      loadTransactions();
    });

    return {
      transactions,
      stats,
      loading,
      searchQuery,
      typeFilter,
      statusFilter,
      currentPage,
      totalPages,
      selectedTransaction,
      loadTransactions,
      clearFilters,
      getAmountPrefix,
      getAmountClass,
      processWithdrawal,
      viewTransactionDetails,
      formatDate,
      exportTransactions,
      nextPage,
      prevPage
    };
  }
}
</script>

<style scoped>
.master-admin-transactions {
  min-height: 100vh;
  background: #f8f9fa;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1.5rem;
  margin-bottom: 2rem;
}

.stat-card {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  align-items: center;
  gap: 1rem;
}

.stat-icon {
  font-size: 2.5rem;
  opacity: 0.8;
}

.stat-info h3 {
  color: #7f8c8d;
  font-size: 0.9rem;
  margin-bottom: 0.5rem;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 1.8rem;
  font-weight: bold;
  color: #2c3e50;
  margin: 0;
}

.filters-section {
  background: white;
  padding: 1.5rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  margin-bottom: 2rem;
}

.search-filter {
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.search-input {
  flex: 1;
  min-width: 250px;
  padding: 0.75rem;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  font-size: 1rem;
}

.filter-select {
  padding: 0.75rem;
  border: 2px solid #e1e8ed;
  border-radius: 6px;
  font-size: 1rem;
  min-width: 150px;
}

.transactions-section {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}

.section-header h2 {
  color: #2c3e50;
  margin: 0;
}

.table-responsive {
  overflow-x: auto;
}

.transactions-table {
  width: 100%;
  border-collapse: collapse;
}

.transactions-table th,
.transactions-table td {
  padding: 1rem;
  text-align: left;
  border-bottom: 1px solid #f0f0f0;
}

.transactions-table th {
  background: #f8f9fa;
  font-weight: 600;
  color: #2c3e50;
}

.transaction-info .transaction-reference {
  font-weight: bold;
  color: #2c3e50;
  margin-bottom: 0.25rem;
}

.transaction-description {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.user-info .user-name {
  font-weight: 500;
  color: #2c3e50;
  margin-bottom: 0.25rem;
}

.user-email {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.transaction-type {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.transaction-type.deposit {
  background: #d4edda;
  color: #155724;
}

.transaction-type.withdrawal {
  background: #f8d7da;
  color: #721c24;
}

.transaction-type.payment {
  background: #d1ecf1;
  color: #0c5460;
}

.transaction-type.refund {
  background: #fff3cd;
  color: #856404;
}

.transaction-type.commission {
  background: #e2e3e5;
  color: #383d41;
}

.transaction-amount {
  font-weight: bold;
  font-size: 1rem;
}

.transaction-amount.positive {
  color: #27ae60;
}

.transaction-amount.negative {
  color: #e74c3c;
}

.transaction-status {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
  font-size: 0.7rem;
  font-weight: bold;
  text-transform: uppercase;
}

.transaction-status.pending {
  background: #fff3cd;
  color: #856404;
}

.transaction-status.completed {
  background: #d4edda;
  color: #155724;
}

.transaction-status.failed {
  background: #f8d7da;
  color: #721c24;
}

.transaction-status.cancelled {
  background: #e2e3e5;
  color: #383d41;
}

.transaction-date {
  color: #7f8c8d;
  font-size: 0.8rem;
}

.transaction-actions {
  display: flex;
  gap: 0.5rem;
}

.btn-action {
  background: none;
  border: none;
  padding: 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  font-size: 1rem;
  transition: background-color 0.3s ease;
}

.btn-action.view:hover {
  background: #e3f2fd;
}

.btn-action.approve:hover {
  background: #d4edda;
}

.btn-action.reject:hover {
  background: #f8d7da;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
  padding-top: 1rem;
  border-top: 1px solid #f0f0f0;
}

.pagination-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s ease;
}

.pagination-btn:hover:not(:disabled) {
  background: #3498db;
  color: white;
  border-color: #3498db;
}

.pagination-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination-info {
  color: #7f8c8d;
  font-size: 0.9rem;
}

/* Modal styles */
.transaction-detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2rem;
}

.detail-section {
  background: #f8f9fa;
  padding: 1.5rem;
  border-radius: 8px;
}

.detail-section.full-width {
  grid-column: 1 / -1;
}

.detail-section h4 {
  color: #2c3e50;
  margin-bottom: 1rem;
  border-bottom: 2px solid #e1e8ed;
  padding-bottom: 0.5rem;
}

.detail-item {
  display: flex;
  justify-content: between;
  margin-bottom: 0.75rem;
}

.detail-item label {
  font-weight: 600;
  color: #2c3e50;
  min-width: 120px;
}

.detail-item span {
  color: #7f8c8d;
}

.metadata {
  background: #2c3e50;
  color: white;
  padding: 1rem;
  border-radius: 6px;
  font-size: 0.8rem;
  overflow-x: auto;
  max-height: 200px;
}

.modal-footer {
  display: flex;
  gap: 1rem;
  justify-content: flex-end;
  padding: 1.5rem;
  border-top: 1px solid #e0e0e0;
}

@media (max-width: 768px) {
  .search-filter {
    flex-direction: column;
  }
  
  .search-input,
  .filter-select {
    min-width: auto;
    width: 100%;
  }
  
  .transaction-detail-grid {
    grid-template-columns: 1fr;
  }
  
  .transaction-actions {
    flex-direction: column;
  }
  
  .modal-footer {
    flex-direction: column;
  }
}
</style>