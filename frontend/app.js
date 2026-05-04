/**
 * Money Manager Application
 * Main application logic for dashboard and transactions
 */

class MoneyManagerApp {
    constructor() {
        this.transactions = [];
        this.init();
    }

    async init() {
        try {
            // Check if this is a callback from OAuth
            if (window.location.search.includes('code=')) {
                this.showScreen('loadingScreen');
                await auth.handleCallback();
                await this.loadTransactions();
                this.showScreen('dashboardScreen');
            } else if (auth.isAuthenticated()) {
                // Already authenticated
                await this.loadTransactions();
                this.showDashboard();
            } else {
                // Show login screen
                this.showScreen('loginScreen');
            }
        } catch (error) {
            console.error('Initialization error:', error);
            this.showError('Authentication Failed', error.message);
        }

        this.attachEventListeners();
    }

    attachEventListeners() {
        // Login button
        const loginBtn = document.getElementById('loginBtn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => auth.login());
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => auth.logout());
        }

        // Transaction form
        const transactionForm = document.getElementById('transactionForm');
        if (transactionForm) {
            transactionForm.addEventListener('submit', (e) => this.handleAddTransaction(e));
        }

        // Retry button
        const retryBtn = document.getElementById('retryBtn');
        if (retryBtn) {
            retryBtn.addEventListener('click', () => location.reload());
        }
    }

    /**
     * Show specific screen
     */
    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        const screen = document.getElementById(screenId);
        if (screen) {
            screen.classList.add('active');
        }
    }

    /**
     * Show dashboard with user info
     */
    showDashboard() {
        const userInfo = auth.getUserInfo();
        if (userInfo) {
            document.getElementById('userName').textContent = userInfo.name || userInfo.email || 'User';
        }
        this.showScreen('dashboardScreen');
        this.updateBalance();
        this.renderTransactions();
    }

    /**
     * Load transactions from backend
     */
    async loadTransactions() {
        try {
            const response = await fetch(API_CONFIG.baseUrl + API_CONFIG.endpoints.transactions, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${auth.getAccessToken()}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Failed to load transactions');
            }

            this.transactions = await response.json();
        } catch (error) {
            console.error('Error loading transactions:', error);
            this.transactions = [];
        }
    }

    /**
     * Handle add transaction
     */
    async handleAddTransaction(e) {
        e.preventDefault();

        const description = document.getElementById('description').value;
        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value;
        const type = document.getElementById('transactionType').value;

        if (!description || !amount || amount <= 0) {
            this.showError('Invalid Input', 'Please fill in all fields correctly');
            return;
        }

        try {
            const response = await fetch(API_CONFIG.baseUrl + API_CONFIG.endpoints.transactions, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${auth.getAccessToken()}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    description,
                    amount,
                    category,
                    type,
                    date: new Date().toISOString(),
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to add transaction');
            }

            const transaction = await response.json();
            this.transactions.unshift(transaction);

            // Clear form
            document.getElementById('transactionForm').reset();

            // Update UI
            this.updateBalance();
            this.renderTransactions();

            // Show success message
            this.showNotification('Transaction added successfully!');
        } catch (error) {
            console.error('Error adding transaction:', error);
            this.showError('Error', error.message);
        }
    }

    /**
     * Delete transaction
     */
    async deleteTransaction(transactionId) {
        if (!confirm('Are you sure you want to delete this transaction?')) {
            return;
        }

        try {
            const response = await fetch(`${API_CONFIG.baseUrl}${API_CONFIG.endpoints.transactions}/${transactionId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${auth.getAccessToken()}`,
                    'Content-Type': 'application/json',
                },
            });

            if (!response.ok) {
                throw new Error('Failed to delete transaction');
            }

            this.transactions = this.transactions.filter(t => t.id !== transactionId);
            this.updateBalance();
            this.renderTransactions();
            this.showNotification('Transaction deleted successfully!');
        } catch (error) {
            console.error('Error deleting transaction:', error);
            this.showError('Error', error.message);
        }
    }

    /**
     * Update balance cards
     */
    updateBalance() {
        const totalIncome = this.transactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

        const totalExpense = this.transactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const totalBalance = totalIncome - totalExpense;

        document.getElementById('totalBalance').textContent = `Rs.${totalBalance.toFixed(2)}`;
        document.getElementById('totalIncome').textContent = `Rs.${totalIncome.toFixed(2)}`;
        document.getElementById('totalExpense').textContent = `Rs.${totalExpense.toFixed(2)}`;
    }

    /**
     * Render transactions list
     */
    renderTransactions() {
        const listContainer = document.getElementById('transactionsList');

        if (this.transactions.length === 0) {
            listContainer.innerHTML = '<p class="empty-state">No transactions yet. Add your first transaction!</p>';
            return;
        }

        listContainer.innerHTML = this.transactions.map((transaction, index) => `
            <div class="transaction-item ${transaction.type}">
                <div class="transaction-left">
                    <div class="transaction-icon">${this.getCategoryEmoji(transaction.category)}</div>
                    <div class="transaction-info">
                        <h4>${transaction.description}</h4>
                        <small>${this.formatDate(transaction.date)}</small>
                    </div>
                </div>
                <div class="transaction-right">
                    <div class="transaction-amount ${transaction.type}">
                        ${transaction.type === 'income' ? '+' : '-'}Rs.${transaction.amount.toFixed(2)}
                    </div>
                    <button class="btn-delete" onclick="app.deleteTransaction('${transaction.id}')">🗑️</button>
                </div>
            </div>
        `).join('');
    }

    /**
     * Utility functions
     */
    getCategoryEmoji(category) {
        const emojis = {
            food: '🍔',
            transport: '🚗',
            entertainment: '🎬',
            utilities: '💡',
            salary: '💼',
            bonus: '🎁',
            other: '📌'
        };
        return emojis[category] || '📌';
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    showError(title, message) {
        document.getElementById('errorTitle').textContent = title;
        document.getElementById('errorMessage').textContent = message;
        this.showScreen('errorScreen');
    }

    showNotification(message) {
        // Create a simple notification
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        document.body.appendChild(notification);

        setTimeout(() => {
            notification.classList.add('show');
        }, 10);

        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }
}

// Initialize app
const app = new MoneyManagerApp();
