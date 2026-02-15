/**
 * Offline Transaction Queue Manager
 * Stores transactions locally when network is unavailable, syncs when restored
 */

const OFFLINE_QUEUE_KEY = 'kiosk_offline_queue';

class OfflineQueueManager {
    constructor() {
        this.isOnline = navigator.onLine;
        this.syncInProgress = false;

        // Listen for online/offline events
        window.addEventListener('online', () => {
            this.isOnline = true;
            this.syncQueue();
        });
        window.addEventListener('offline', () => {
            this.isOnline = false;
        });
    }

    /**
     * Get all queued transactions
     */
    getQueue() {
        try {
            const stored = localStorage.getItem(OFFLINE_QUEUE_KEY);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            console.error('Failed to read offline queue:', e);
            return [];
        }
    }

    /**
     * Save queue to localStorage
     */
    saveQueue(queue) {
        try {
            localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
        } catch (e) {
            console.error('Failed to save offline queue:', e);
        }
    }

    /**
     * Add a transaction to the offline queue
     */
    queueTransaction(transaction) {
        const queue = this.getQueue();
        const offlineTransaction = {
            id: `offline_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            queued_at: new Date().toISOString(),
            sync_attempts: 0,
            status: 'pending',
            data: {
                wallet_type: transaction.wallet_type,
                account_number: transaction.account_number,
                amount: transaction.amount,
                bills: transaction.bills || [],
                session_token: transaction.session_token,
            }
        };

        queue.push(offlineTransaction);
        this.saveQueue(queue);

        console.log('Transaction queued offline:', offlineTransaction.id);
        return offlineTransaction;
    }

    /**
     * Sync all pending transactions
     */
    async syncQueue() {
        if (this.syncInProgress || !this.isOnline) return;

        this.syncInProgress = true;
        const queue = this.getQueue();
        const pendingTransactions = queue.filter(t => t.status === 'pending');

        console.log(`Syncing ${pendingTransactions.length} offline transactions...`);

        for (const tx of pendingTransactions) {
            try {
                tx.sync_attempts++;

                const response = await fetch(
                    `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/offline/sync`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            local_ref: tx.id,
                            kiosk_id: process.env.REACT_APP_KIOSK_ID || 'KIOSK-001',
                            ...tx.data,
                            transaction_time: tx.queued_at,
                        })
                    }
                );

                const result = await response.json();

                if (result.success) {
                    tx.status = 'synced';
                    tx.synced_at = new Date().toISOString();
                    tx.server_reference = result.transaction?.reference;
                    console.log(`Synced: ${tx.id} -> ${tx.server_reference}`);
                } else {
                    if (tx.sync_attempts >= 3) {
                        tx.status = 'failed';
                        tx.error = result.message;
                    }
                }
            } catch (error) {
                console.error(`Sync failed for ${tx.id}:`, error);
                if (tx.sync_attempts >= 3) {
                    tx.status = 'failed';
                    tx.error = error.message;
                }
            }
        }

        this.saveQueue(queue);
        this.syncInProgress = false;

        // Report sync results
        return {
            synced: queue.filter(t => t.status === 'synced').length,
            failed: queue.filter(t => t.status === 'failed').length,
            pending: queue.filter(t => t.status === 'pending').length,
        };
    }

    /**
     * Clear synced transactions (keep failed ones for review)
     */
    clearSynced() {
        const queue = this.getQueue();
        const remaining = queue.filter(t => t.status !== 'synced');
        this.saveQueue(remaining);
    }

    /**
     * Get queue status
     */
    getStatus() {
        const queue = this.getQueue();
        return {
            total: queue.length,
            pending: queue.filter(t => t.status === 'pending').length,
            synced: queue.filter(t => t.status === 'synced').length,
            failed: queue.filter(t => t.status === 'failed').length,
            isOnline: this.isOnline,
        };
    }
}

// Singleton instance
const offlineQueue = new OfflineQueueManager();

export default offlineQueue;
