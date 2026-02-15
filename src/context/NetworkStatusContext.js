import React, { createContext, useContext, useState, useEffect } from 'react';

const NetworkStatusContext = createContext();

export function NetworkStatusProvider({ children }) {
    const [isOnline, setIsOnline] = useState(true);
    const [backendReachable, setBackendReachable] = useState(true);
    const [lastChecked, setLastChecked] = useState(null);

    // Check browser online status
    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Periodically check backend connectivity
    useEffect(() => {
        const checkBackend = async () => {
            try {
                const response = await fetch(
                    `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/health`,
                    { method: 'GET', timeout: 5000 }
                );
                setBackendReachable(response.ok);
            } catch (error) {
                setBackendReachable(false);
            }
            setLastChecked(new Date());
        };

        // Check immediately
        checkBackend();

        // Check every 30 seconds
        const interval = setInterval(checkBackend, 30000);

        return () => clearInterval(interval);
    }, []);

    const value = {
        isOnline,
        backendReachable,
        isHealthy: isOnline && backendReachable,
        lastChecked,
        checkNow: async () => {
            try {
                const response = await fetch(
                    `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/health`,
                    { method: 'GET' }
                );
                setBackendReachable(response.ok);
                setLastChecked(new Date());
                return response.ok;
            } catch (error) {
                setBackendReachable(false);
                return false;
            }
        }
    };

    return (
        <NetworkStatusContext.Provider value={value}>
            {children}
        </NetworkStatusContext.Provider>
    );
}

export function useNetworkStatus() {
    const context = useContext(NetworkStatusContext);
    if (!context) {
        throw new Error('useNetworkStatus must be used within a NetworkStatusProvider');
    }
    return context;
}

// Network Status Indicator Component
export function NetworkStatusIndicator({ style = {} }) {
    const { isOnline, backendReachable, isHealthy } = useNetworkStatus();

    const getStatusColor = () => {
        if (!isOnline) return '#e74c3c'; // Red - No internet
        if (!backendReachable) return '#f39c12'; // Orange - Backend issue
        return '#2ecc71'; // Green - All good
    };

    const getStatusText = () => {
        if (!isOnline) return 'Offline';
        if (!backendReachable) return 'Server Issue';
        return 'Connected';
    };

    return (
        <div style={{
            position: 'fixed',
            bottom: '1rem',
            right: '1rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 1rem',
            background: 'rgba(0,0,0,0.5)',
            borderRadius: '20px',
            fontSize: '0.75rem',
            color: 'white',
            zIndex: 1000,
            ...style
        }}>
            <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: getStatusColor(),
                boxShadow: `0 0 8px ${getStatusColor()}`
            }} />
            <span>{getStatusText()}</span>
        </div>
    );
}
