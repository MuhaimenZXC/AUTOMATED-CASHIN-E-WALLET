import React, { createContext, useContext, useReducer, useCallback } from 'react';

const KioskContext = createContext();

const initialState = {
    sessionToken: null,
    kioskId: 'KIOSK-001',
    user: null,
    selectedService: null, // 'gcash', 'maya', 'eload'
    selectedNetwork: null, // 'globe', 'smart', etc. (for eload)
    walletType: null,
    accountNumber: '',
    totalInserted: 0,
    bills: [],
    transaction: null,
    error: null,
    isProcessing: false,
    settings: { charge_fee: 0 }, // Global settings
    // Short payment grace period
    targetAmount: 0, // Total amount required (including fees)
    adjustedAmount: null, // Net amount if customer accepts short payment
    graceActive: false, // Whether grace period is active
};

function kioskReducer(state, action) {
    switch (action.type) {
        case 'SET_SESSION':
            return { ...state, sessionToken: action.payload };
        case 'SET_USER':
            return { ...state, user: action.payload };
        case 'SET_SERVICE':
            return {
                ...state,
                selectedService: action.payload.service,
                // Reset related fields when service changes
                selectedNetwork: null,
                walletType: action.payload.service === 'eload' ? null : action.payload.service
            };
        case 'SET_NETWORK':
            return {
                ...state,
                selectedNetwork: action.payload,
                walletType: action.payload + '_load' // e.g. 'globe_load'
            };
        case 'SET_WALLET':
            return {
                ...state,
                walletType: action.payload.type,
                accountNumber: action.payload.accountNumber
            };
        case 'ADD_BILL':
            return {
                ...state,
                bills: [...state.bills, action.payload],
                totalInserted: state.totalInserted + action.payload.denomination,
            };
        case 'SET_TRANSACTION':
            return { ...state, transaction: action.payload };
        case 'SET_ERROR':
            return { ...state, error: action.payload };
        case 'SET_PROCESSING':
            return { ...state, isProcessing: action.payload };
        case 'SET_SETTINGS':
            return { ...state, settings: action.payload };
        case 'SET_TARGET_AMOUNT':
            return { ...state, targetAmount: action.payload };
        case 'SET_ADJUSTED_AMOUNT':
            return { ...state, adjustedAmount: action.payload };
        case 'SET_GRACE_ACTIVE':
            return { ...state, graceActive: action.payload };
        case 'RESET':
            return { ...initialState, kioskId: state.kioskId, settings: state.settings };
        default:
            return state;
    }
}

export function KioskProvider({ children }) {
    const [state, dispatch] = useReducer(kioskReducer, initialState);

    const startSession = useCallback(async () => {
        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/session/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ kiosk_id: state.kioskId }),
            });
            const data = await response.json();
            if (data.success) {
                dispatch({ type: 'SET_SESSION', payload: data.session.token });
            }
            return data;
        } catch (error) {
            console.error('Failed to start session:', error);
            return { success: false, message: 'Connection error' };
        }
    }, [state.kioskId]);

    const identifyUser = useCallback(async (identifier, type) => {
        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/user/identify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_token: state.sessionToken,
                    identifier,
                    identifier_type: type,
                }),
            });
            const data = await response.json();
            if (data.success) {
                dispatch({ type: 'SET_USER', payload: data.user });
            }
            return data;
        } catch (error) {
            return { success: false, message: 'Connection error' };
        }
    }, [state.sessionToken]);

    const validateAccount = useCallback(async (walletType, accountNumber) => {
        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/account/validate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_token: state.sessionToken,
                    wallet_type: walletType,
                    account_number: accountNumber,
                }),
            });
            return await response.json();
        } catch (error) {
            return { success: false, message: 'Connection error' };
        }
    }, [state.sessionToken]);

    const recordBill = useCallback(async (denomination) => {
        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/bill/insert`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_token: state.sessionToken,
                    denomination,
                    is_accepted: true,
                }),
            });
            const data = await response.json();
            if (data.success) {
                dispatch({ type: 'ADD_BILL', payload: data.bill });
            }
            return data;
        } catch (error) {
            return { success: false, message: 'Connection error' };
        }
    }, [state.sessionToken]);

    const processTransaction = useCallback(async (agentPin) => {
        dispatch({ type: 'SET_PROCESSING', payload: true });
        try {
            // Build request body, include adjusted_net_amount if set (for short payment)
            const requestBody = {
                session_token: state.sessionToken,
                wallet_type: state.walletType,
                account_number: state.accountNumber,
                agent_pin: agentPin, // Include Agent PIN
            };

            // If adjusted amount is set (short payment accepted), include it
            if (state.adjustedAmount !== null && state.adjustedAmount >= 0) {
                requestBody.adjusted_net_amount = state.adjustedAmount;
            }

            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/transaction/process`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody),
            });
            const data = await response.json();
            if (data.success) {
                dispatch({ type: 'SET_TRANSACTION', payload: data.transaction });
            } else {
                dispatch({ type: 'SET_ERROR', payload: data.message });
            }
            return data;
        } catch (error) {
            dispatch({ type: 'SET_ERROR', payload: 'Connection error' });
            return { success: false, message: 'Connection error' };
        } finally {
            dispatch({ type: 'SET_PROCESSING', payload: false });
        }
    }, [state.sessionToken, state.walletType, state.accountNumber, state.adjustedAmount]);

    const fetchSettings = useCallback(async () => {
        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/kiosk/settings`);
            const data = await response.json();
            if (data) { // Assuming data matches structure
                dispatch({ type: 'SET_SETTINGS', payload: data });
            }
            return data;
        } catch (error) {
            console.error('Failed to load settings', error);
            return null;
        }
    }, []);

    const reset = useCallback(() => {
        dispatch({ type: 'RESET' });
    }, []);

    // Helper to calculate required amount based on desired cash-in
    const calculateRequiredAmount = useCallback((desiredAmount) => {
        const feePercent = state.settings?.charge_fee || 0;
        // requiredAmount = desiredAmount / (1 - feePercent/100)
        // e.g., for 100 with 8% fee: 100 / 0.92 = 108.70 → rounded up
        const required = Math.ceil(desiredAmount / (1 - feePercent / 100));
        return required;
    }, [state.settings]);

    // Helper to calculate net amount from inserted amount
    const calculateNetAmount = useCallback((insertedAmount) => {
        const feePercent = state.settings?.charge_fee || 0;
        const fee = insertedAmount * (feePercent / 100);
        const net = Math.floor(insertedAmount - fee);
        return net;
    }, [state.settings]);

    const value = {
        ...state,
        startSession,
        identifyUser,
        validateAccount,
        recordBill,
        processTransaction,
        setWallet: (type, accountNumber) =>
            dispatch({ type: 'SET_WALLET', payload: { type, accountNumber } }),
        setService: (service) => dispatch({ type: 'SET_SERVICE', payload: { service } }),
        setNetwork: (network) => dispatch({ type: 'SET_NETWORK', payload: network }),
        setTargetAmount: (amount) => dispatch({ type: 'SET_TARGET_AMOUNT', payload: amount }),
        setAdjustedAmount: (amount) => dispatch({ type: 'SET_ADJUSTED_AMOUNT', payload: amount }),
        setGraceActive: (active) => dispatch({ type: 'SET_GRACE_ACTIVE', payload: active }),
        calculateRequiredAmount,
        calculateNetAmount,
        fetchSettings,
        reset,
    };

    return (
        <KioskContext.Provider value={value}>
            {children}
        </KioskContext.Provider>
    );
}

export function useKiosk() {
    const context = useContext(KioskContext);
    if (!context) {
        throw new Error('useKiosk must be used within a KioskProvider');
    }
    return context;
}
