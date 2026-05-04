/**
 * Transaction Routes
 * Handles CRUD operations for user transactions
 */

const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { runQuery, getRow, getAllRows } = require('../database/db');

const router = express.Router();

/**
 * Middleware to extract user ID from token
 */
async function getUserIdFromToken(req, res, next) {
    try {
        const token = req.headers.authorization?.split(' ')[1];

        if (!token) {
            return res.status(401).json({ error: 'No access token provided' });
        }

        // For development, we'll extract user ID from token or use a placeholder
        // In production, you should verify the token properly using a library
        try {
            // Simple base64 decoding of JWT payload (not verification)
            const parts = token.split('.');
            if (parts.length >= 2) {
                const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
                req.userId = payload.sub || payload.user_id || 'default_user';
            } else {
                req.userId = 'user_' + token.substring(0, 10);
            }
        } catch (e) {
            // If JWT decode fails, use a placeholder
            req.userId = 'user_' + token.substring(0, 10);
        }

        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
}

router.use(getUserIdFromToken);

/**
 * GET /api/transactions
 * Get all transactions for authenticated user
 */
router.get('/', async (req, res) => {
    try {
        const userId = req.userId;
        const sortBy = req.query.sortBy || 'date';
        const order = req.query.order === 'asc' ? 'ASC' : 'DESC';

        let query = 'SELECT * FROM transactions WHERE user_id = ?';

        if (sortBy === 'amount') {
            query += ` ORDER BY amount ${order}`;
        } else if (sortBy === 'type') {
            query += ` ORDER BY type ${order}, date DESC`;
        } else {
            query += ` ORDER BY date ${order}`;
        }

        const transactions = await getAllRows(query, [userId]);

        res.json(transactions);

    } catch (error) {
        console.error('Error fetching transactions:', error);
        res.status(500).json({ error: 'Failed to fetch transactions' });
    }
});

/**
 * GET /api/transactions/summary
 * Get summary statistics for user transactions
 */
router.get('/summary', async (req, res) => {
    try {
        const userId = req.userId;

        const summary = await getRow(`
            SELECT
                COUNT(*) as totalTransactions,
                SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as totalIncome,
                SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as totalExpense,
                COUNT(DISTINCT category) as categoriesUsed
            FROM transactions
            WHERE user_id = ?
        `, [userId]);

        const balance = (summary.totalIncome || 0) - (summary.totalExpense || 0);

        res.json({
            totalTransactions: summary.totalTransactions || 0,
            totalIncome: summary.totalIncome || 0,
            totalExpense: summary.totalExpense || 0,
            balance: balance,
            categoriesUsed: summary.categoriesUsed || 0,
        });

    } catch (error) {
        console.error('Error fetching summary:', error);
        res.status(500).json({ error: 'Failed to fetch summary' });
    }
});

/**
 * GET /api/transactions/:id
 * Get specific transaction
 */
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;

        const transaction = await getRow(
            'SELECT * FROM transactions WHERE id = ? AND user_id = ?',
            [id, userId]
        );

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        res.json(transaction);

    } catch (error) {
        console.error('Error fetching transaction:', error);
        res.status(500).json({ error: 'Failed to fetch transaction' });
    }
});

/**
 * POST /api/transactions
 * Create new transaction
 */
router.post('/', async (req, res) => {
    try {
        const { description, amount, category, type, date } = req.body;
        const userId = req.userId;

        // Validation
        if (!description || !amount || !category || !type) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (type !== 'income' && type !== 'expense') {
            return res.status(400).json({ error: 'Invalid transaction type' });
        }

        if (amount <= 0) {
            return res.status(400).json({ error: 'Amount must be positive' });
        }

        const transactionId = uuidv4();
        const transactionDate = date || new Date().toISOString();

        await runQuery(
            `INSERT INTO transactions (id, user_id, description, amount, category, type, date)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [transactionId, userId, description, amount, category, type, transactionDate]
        );

        const newTransaction = await getRow(
            'SELECT * FROM transactions WHERE id = ?',
            [transactionId]
        );

        res.status(201).json(newTransaction);

    } catch (error) {
        console.error('Error creating transaction:', error);
        res.status(500).json({ error: 'Failed to create transaction' });
    }
});

/**
 * PUT /api/transactions/:id
 * Update transaction
 */
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;
        const { description, amount, category, type, date } = req.body;

        // Verify ownership
        const transaction = await getRow(
            'SELECT * FROM transactions WHERE id = ? AND user_id = ?',
            [id, userId]
        );

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        // Update fields
        const updates = [];
        const values = [];

        if (description !== undefined) {
            updates.push('description = ?');
            values.push(description);
        }
        if (amount !== undefined) {
            if (amount <= 0) {
                return res.status(400).json({ error: 'Amount must be positive' });
            }
            updates.push('amount = ?');
            values.push(amount);
        }
        if (category !== undefined) {
            updates.push('category = ?');
            values.push(category);
        }
        if (type !== undefined) {
            if (type !== 'income' && type !== 'expense') {
                return res.status(400).json({ error: 'Invalid transaction type' });
            }
            updates.push('type = ?');
            values.push(type);
        }
        if (date !== undefined) {
            updates.push('date = ?');
            values.push(date);
        }

        updates.push('updated_at = CURRENT_TIMESTAMP');
        values.push(id, userId);

        const query = `UPDATE transactions SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`;

        await runQuery(query, values);

        const updatedTransaction = await getRow(
            'SELECT * FROM transactions WHERE id = ?',
            [id]
        );

        res.json(updatedTransaction);

    } catch (error) {
        console.error('Error updating transaction:', error);
        res.status(500).json({ error: 'Failed to update transaction' });
    }
});

/**
 * DELETE /api/transactions/:id
 * Delete transaction
 */
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.userId;

        // Verify ownership
        const transaction = await getRow(
            'SELECT * FROM transactions WHERE id = ? AND user_id = ?',
            [id, userId]
        );

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found' });
        }

        await runQuery(
            'DELETE FROM transactions WHERE id = ? AND user_id = ?',
            [id, userId]
        );

        res.json({ message: 'Transaction deleted successfully' });

    } catch (error) {
        console.error('Error deleting transaction:', error);
        res.status(500).json({ error: 'Failed to delete transaction' });
    }
});

module.exports = router;
