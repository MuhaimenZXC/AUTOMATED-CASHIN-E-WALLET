/**
 * Analytics Tracker
 * Tracks user interactions for usage heatmaps and service popularity
 */

const KIOSK_ID = process.env.REACT_APP_KIOSK_ID || 'KIOSK-001';
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000';

class AnalyticsTracker {
    constructor() {
        this.eventBuffer = [];
        this.flushInterval = null;
        this.startFlushInterval();
    }

    startFlushInterval() {
        // Flush events every 30 seconds
        this.flushInterval = setInterval(() => {
            this.flush();
        }, 30000);
    }

    /**
     * Track an analytics event
     */
    track(eventType, eventValue = null, metadata = null) {
        const event = {
            kiosk_id: KIOSK_ID,
            event_type: eventType,
            event_value: eventValue,
            session_token: sessionStorage.getItem('session_token'),
            metadata: metadata,
            timestamp: new Date().toISOString(),
        };

        this.eventBuffer.push(event);

        // Flush immediately for important events
        if (['transaction_completed', 'transaction_failed', 'error'].includes(eventType)) {
            this.flush();
        }
    }

    /**
     * Track service selection
     */
    trackServiceSelected(service) {
        this.track('service_selected', service);
    }

    /**
     * Track network/provider selection
     */
    trackNetworkSelected(network) {
        this.track('network_selected', network);
    }

    /**
     * Track session start
     */
    trackSessionStarted() {
        this.track('session_started');
    }

    /**
     * Track cash insertion
     */
    trackCashInserted(denomination, total) {
        this.track('cash_inserted', String(denomination), { total });
    }

    /**
     * Track transaction completed
     */
    trackTransactionCompleted(amount, walletType) {
        this.track('transaction_completed', walletType, { amount });
    }

    /**
     * Track transaction failed
     */
    trackTransactionFailed(reason, walletType) {
        this.track('transaction_failed', walletType, { reason });
    }

    /**
     * Track screen view
     */
    trackScreenView(screenName) {
        this.track('screen_view', screenName);
    }

    /**
     * Flush buffered events to server
     */
    async flush() {
        if (this.eventBuffer.length === 0) return;

        const eventsToSend = [...this.eventBuffer];
        this.eventBuffer = [];

        try {
            for (const event of eventsToSend) {
                await fetch(`${API_URL}/api/kiosk/log-analytics`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(event),
                });
            }
        } catch (error) {
            // Put events back if failed
            this.eventBuffer = [...eventsToSend, ...this.eventBuffer];
            console.warn('Analytics flush failed:', error);
        }
    }

    /**
     * Stop the tracker
     */
    destroy() {
        if (this.flushInterval) {
            clearInterval(this.flushInterval);
        }
        this.flush();
    }
}

// Singleton instance
const analytics = new AnalyticsTracker();

export default analytics;
