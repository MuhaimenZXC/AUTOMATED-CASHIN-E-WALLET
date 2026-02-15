import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { useInactivityTimer, TimeoutWarningModal } from '../hooks/useInactivityTimer';
import soundManager from '../utils/soundManager';
import ShortPaymentModal from './ShortPaymentModal';
import PinModal from './PinModal';

// Transaction limits
const MIN_AMOUNT = 20;
const MAX_AMOUNT = 5000;
const GRACE_PERIOD_SECONDS = 60;

// Denominations
const BILL_DENOMINATIONS = [20, 50, 100, 200, 500, 1000];
const COIN_DENOMINATIONS = [1, 5, 10, 20];

function CashInsertScreen() {
    const navigate = useNavigate();
    const {
        walletType,
        accountNumber,
        totalInserted,
        bills,
        recordBill,
        settings,
        calculateNetAmount,
        setAdjustedAmount,
        targetAmount, // Pre-selected target from AmountPreviewScreen
    } = useKiosk();
    const [isAccepting, setIsAccepting] = useState(false);
    const [lastInserted, setLastInserted] = useState(null);
    const [insertType, setInsertType] = useState(null); // 'bill' or 'coin'
    const [showShortPaymentModal, setShowShortPaymentModal] = useState(false);
    const [showPinModal, setShowPinModal] = useState(false);
    const [hardwareConnected, setHardwareConnected] = useState(true);
    const wsRef = useRef(null);

    // Longer timeout during cash insertion (120 seconds)
    const { showWarning, countdown, dismissWarning, resetTimer } = useInactivityTimer(120000);

    useEffect(() => {
        // Connect to hardware controller WebSocket
        let socket = null;

        const connectHardware = () => {
            try {
                socket = new WebSocket('ws://localhost:8765');
                wsRef.current = socket;

                socket.onopen = () => {
                    console.log('Connected to hardware controller');
                    if (isMountRef.current) { // Ensure still mounted
                        setHardwareConnected(true);
                        setIsAccepting(true);
                    }

                    // Enable both bill and coin acceptors
                    // Check socket state specifically for THIS socket
                    if (socket.readyState === WebSocket.OPEN) {
                        socket.send(JSON.stringify({ command: 'enable_acceptor' }));
                        socket.send(JSON.stringify({ command: 'enable_coin_acceptor' }));
                    }
                };

                socket.onclose = () => {
                    if (isMountRef.current) {
                        setHardwareConnected(false);
                        setIsAccepting(false);
                    }
                };

                socket.onmessage = async (event) => {
                    const data = JSON.parse(event.data);

                    // Reset inactivity timer on any hardware event
                    if (isMountRef.current) {
                        resetTimer();
                    }

                    // Handle bill insertion
                    if (data.event === 'bill_inserted' && data.data.accepted) {
                        soundManager.billAccepted();
                        setLastInserted(data.data.denomination);
                        setInsertType('bill');
                        await recordBill(data.data.denomination, 'bill');
                        setTimeout(() => setLastInserted(null), 2000);
                    }

                    // Handle coin insertion
                    if (data.event === 'coin_inserted' && data.data.accepted) {
                        soundManager.coinAccepted?.() || soundManager.billAccepted();
                        setLastInserted(data.data.denomination);
                        setInsertType('coin');
                        await recordBill(data.data.denomination, 'coin');
                        setTimeout(() => setLastInserted(null), 2000);
                    }

                    // Handle rejected
                    if (data.event === 'bill_rejected' || data.event === 'coin_rejected') {
                        soundManager.error?.();
                    }
                };

                socket.onerror = (error) => {
                    console.log('Hardware WebSocket error (running in simulation mode)');
                    if (isMountRef.current) {
                        setHardwareConnected(false);
                    }
                };
            } catch (error) {
                console.log('Could not connect to hardware controller');
                if (isMountRef.current) {
                    setHardwareConnected(false);
                }
            }
        };

        const isMountRef = { current: true };
        connectHardware();

        return () => {
            isMountRef.current = false;
            if (socket) {
                if (socket.readyState === WebSocket.OPEN) {
                    socket.send(JSON.stringify({ command: 'disable_acceptor' }));
                    socket.send(JSON.stringify({ command: 'disable_coin_acceptor' }));
                }
                socket.close();
            }
            if (wsRef.current === socket) {
                wsRef.current = null;
            }
        };
    }, [recordBill]);

    const handleSimulateBill = async (denomination) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                command: 'simulate_bill',
                data: { denomination }
            }));
        } else {
            setLastInserted(denomination);
            setInsertType('bill');
            await recordBill(denomination, 'bill');
            setTimeout(() => setLastInserted(null), 2000);
        }
    };

    const handleSimulateCoin = async (denomination) => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({
                command: 'simulate_coin',
                data: { denomination }
            }));
        } else {
            setLastInserted(denomination);
            setInsertType('coin');
            await recordBill(denomination, 'coin');
            setTimeout(() => setLastInserted(null), 2000);
        }
    };

    // Calculate fee and check if payment is short
    const feePercent = settings?.charge_fee || 0;
    const currentNetAmount = calculateNetAmount ? calculateNetAmount(totalInserted) : Math.floor(totalInserted * (1 - feePercent / 100));

    // Calculate what the customer is "short" by looking at the fee requirement
    // If customer inserted 107 and fee is 8%, net would be 98.44 → 98
    // They wanted 100, so they're short. But we don't know their target.
    // Instead, we just allow them to proceed with whatever they have, 
    // OR show the modal if we detect they might want to add more.

    const handleProceed = useCallback(() => {
        if (totalInserted <= 0) return;

        // Check if amount meets minimum
        if (currentNetAmount < MIN_AMOUNT) {
            // Show short payment modal - they should insert more
            setShowShortPaymentModal(true);
            return;
        }

        // Show PIN Modal instead of navigating directly
        setAdjustedAmount?.(null); // Ensure we are processing normal amount
        setShowPinModal(true);
    }, [totalInserted, currentNetAmount, setAdjustedAmount]);

    const handlePinConfirm = useCallback((pin) => {
        setShowPinModal(false);
        navigate('/processing', { state: { agentPin: pin } });
    }, [navigate]);

    const handlePinCancel = useCallback(() => {
        setShowPinModal(false);
    }, []);

    // Handle when user accepts the reduced amount from modal
    const handleAcceptReduced = useCallback(() => {
        setShowShortPaymentModal(false);
        // 1. handleAcceptReduced -> sets pending adjustment -> opens PIN.
        // 2. handleProceed -> opens PIN.
        // 3. handlePinConfirm -> checks if pending adjustment exists?

        // Actually, existing handleAcceptReduced logic was: setAdjustedAmount(currentNetAmount) -> navigate.
        // So we can just setAdjustedAmount then open PIN.

        // But setAdjustedAmount is from Context, we might want to do it right before navigation?
        // Let's stick to: handleAcceptReduced -> setShowPinModal(true). 
        // And inside handlePinConfirm, we need to know if we are doing "adjusted" or "normal".

        // However, `setAdjustedAmount` updates the CONTEXT. 
        // If we call it in handleAcceptReduced, context updates.
        // Then we open PIN. 
        // Then handlePinConfirm navigates. 
        // ProcessingScreen reads context.adjustedAmount.

        // So yes, calling setAdjustedAmount here is fine.
        setAdjustedAmount?.(currentNetAmount);
        setShowPinModal(true);
    }, [currentNetAmount, setAdjustedAmount]);

    // Handle when user wants to insert more (just close modal, keep accepting)
    const handleInsertMore = useCallback(() => {
        // Modal will stay open but user can insert more
        // The modal will update in real-time as totalInserted changes
    }, []);

    // Handle modal cancel - return to home
    const handleModalCancel = useCallback(() => {
        setShowShortPaymentModal(false);
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ command: 'disable_acceptor' }));
            wsRef.current.send(JSON.stringify({ command: 'disable_coin_acceptor' }));
        }
        navigate('/');
    }, [navigate]);

    const handleCancel = () => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
            wsRef.current.send(JSON.stringify({ command: 'disable_acceptor' }));
            wsRef.current.send(JSON.stringify({ command: 'disable_coin_acceptor' }));
        }
        navigate('/');
    };

    const walletNames = {
        gcash: 'GCash',
        maya: 'Maya',
        globe: 'Globe Load',
        smart: 'Smart Load',
        tm: 'TM Load',
        tnt: 'TNT Load',
        dito: 'DITO Load'
    };

    // Check if amount is within limits
    const isUnderMin = totalInserted > 0 && totalInserted < MIN_AMOUNT;
    const isOverMax = totalInserted > MAX_AMOUNT;

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
                style={{ width: '100%' }}
            >
                <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
                    💵 Ihulog ang Kwarta
                </h2>
                <p className="text-gray">
                    {walletNames[walletType] || walletType} • {accountNumber}
                </p>

                {/* Transaction Limits */}
                <div style={{
                    display: 'flex',
                    justifyContent: 'center',
                    gap: '2rem',
                    marginTop: '0.5rem',
                    marginBottom: '1rem',
                    fontSize: '0.9rem',
                    color: 'var(--gray)'
                }}>
                    <span>Min: ₱{MIN_AMOUNT}</span>
                    <span>|</span>
                    <span>Max: ₱{MAX_AMOUNT.toLocaleString()}</span>
                </div>

                {/* No Change Warning */}
                <div style={{
                    background: 'rgba(231, 76, 60, 0.1)',
                    border: '1px solid var(--danger)',
                    borderRadius: '12px',
                    padding: '0.75rem 1rem',
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                }}>
                    <span style={{ fontSize: '1.5rem' }}>⚠️</span>
                    <div style={{ textAlign: 'left', flex: 1 }}>
                        <p style={{ fontSize: '0.85rem', fontWeight: 'bold', color: 'var(--danger)', margin: 0 }}>
                            Walay Sukli / No Change
                        </p>
                        <p style={{ fontSize: '0.75rem', color: 'var(--gray)', margin: 0 }}>
                            Gamita ang coins para exact ang amount. Ang sobra mahimong dugang cash-in.
                        </p>
                    </div>
                </div>

                {/* Target Amount Display (if set from preview) */}
                {targetAmount > 0 && (
                    <div style={{
                        background: 'rgba(0, 174, 239, 0.1)',
                        border: '1px solid var(--info)',
                        borderRadius: '12px',
                        padding: '0.75rem 1rem',
                        marginBottom: '1rem',
                        textAlign: 'center',
                    }}>
                        <p style={{ fontSize: '0.8rem', color: 'var(--gray)', margin: 0 }}>
                            Target: <strong style={{ color: 'white' }}>₱{targetAmount}</strong>
                            {totalInserted >= targetAmount && (
                                <span style={{ color: 'var(--success)', marginLeft: '0.5rem' }}>
                                    ✓ Naabot na!
                                </span>
                            )}
                            {totalInserted > 0 && totalInserted < targetAmount && (
                                <span style={{ color: 'var(--warning)', marginLeft: '0.5rem' }}>
                                    (kulang ₱{targetAmount - totalInserted})
                                </span>
                            )}
                        </p>
                    </div>
                )}

                {/* Insert Indicators */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
                    {/* Bill Slot */}
                    <div className={`bill-slot ${isAccepting ? 'active' : ''}`} style={{ flex: 1 }}>
                        <motion.div
                            animate={{ y: [0, -8, 0] }}
                            transition={{ repeat: Infinity, duration: 1.5 }}
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '0.5rem',
                                color: 'var(--primary)',
                            }}
                        >
                            <span style={{ fontSize: '2rem' }}>💵</span>
                            <span>Isulod ang Bills</span>
                        </motion.div>
                    </div>

                    {/* Coin Slot */}
                    <div className={`bill-slot ${isAccepting ? 'active' : ''}`} style={{ flex: 1 }}>
                        <motion.div
                            animate={{ y: [0, -8, 0] }}
                            transition={{ repeat: Infinity, duration: 1.5, delay: 0.5 }}
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '0.5rem',
                                color: 'var(--secondary)',
                            }}
                        >
                            <span style={{ fontSize: '2rem' }}>🪙</span>
                            <span>Isulod ang Coins</span>
                        </motion.div>
                    </div>
                </div>

                {/* Last Inserted Indicator */}
                {lastInserted && (
                    <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0, opacity: 0 }}
                        style={{
                            position: 'fixed',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            background: insertType === 'bill' ? 'var(--success)' : 'var(--secondary)',
                            color: 'white',
                            padding: '2rem 3rem',
                            borderRadius: '20px',
                            fontSize: '2rem',
                            fontWeight: 'bold',
                            zIndex: 100,
                            boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                        }}
                    >
                        {insertType === 'bill' ? '💵' : '🪙'} +₱{lastInserted}
                    </motion.div>
                )}

                {/* Amount Display */}
                <div className="amount-display" style={{
                    color: isUnderMin ? 'var(--warning)' : isOverMax ? 'var(--danger)' : 'var(--success)'
                }}>
                    <small>₱</small>
                    {totalInserted.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                </div>

                {/* Warning Messages */}
                {isUnderMin && (
                    <p style={{ color: 'var(--warning)', fontSize: '0.875rem', marginTop: '-0.5rem' }}>
                        ⚠️ Minimum is ₱{MIN_AMOUNT}. Insert more.
                    </p>
                )}
                {isOverMax && (
                    <p style={{ color: 'var(--danger)', fontSize: '0.875rem', marginTop: '-0.5rem' }}>
                        ⚠️ Maximum is ₱{MAX_AMOUNT}. Cannot add more.
                    </p>
                )}

                {/* Bills/Coins Inserted */}
                {bills.length > 0 && (
                    <div className="bill-list">
                        {bills.map((item, index) => (
                            <motion.span
                                key={index}
                                className="bill-chip"
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                style={{
                                    background: item.type === 'coin'
                                        ? 'rgba(123, 44, 191, 0.3)'
                                        : 'rgba(0, 191, 114, 0.3)'
                                }}
                            >
                                {item.type === 'coin' ? '🪙' : '💵'} ₱{item.denomination}
                            </motion.span>
                        ))}
                    </div>
                )}

                {/* Simulation Panel */}
                <div style={{
                    marginTop: '2rem',
                    padding: '1rem',
                    background: 'rgba(255, 165, 2, 0.1)',
                    borderRadius: '12px',
                    border: '1px dashed var(--warning)'
                }}>
                    <p style={{
                        fontSize: '0.75rem',
                        color: 'var(--warning)',
                        marginBottom: '0.75rem'
                    }}>
                        🧪 Simulation Mode - Click to insert
                    </p>

                    {/* Bill Simulation */}
                    <div style={{ marginBottom: '0.75rem' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>💵 Bills:</span>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                            {BILL_DENOMINATIONS.map((denom) => (
                                <motion.button
                                    key={`bill-${denom}`}
                                    className="btn"
                                    style={{
                                        background: 'rgba(0, 191, 114, 0.2)',
                                        padding: '0.5rem 0.75rem',
                                        fontSize: '0.875rem',
                                        border: '1px solid var(--success)'
                                    }}
                                    onClick={() => handleSimulateBill(denom)}
                                    whileTap={{ scale: 0.9 }}
                                    disabled={totalInserted + denom > MAX_AMOUNT}
                                >
                                    ₱{denom}
                                </motion.button>
                            ))}
                        </div>
                    </div>

                    {/* Coin Simulation */}
                    <div>
                        <span style={{ fontSize: '0.75rem', color: 'var(--gray)' }}>🪙 Coins:</span>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                            {COIN_DENOMINATIONS.map((denom) => (
                                <motion.button
                                    key={`coin-${denom}`}
                                    className="btn"
                                    style={{
                                        background: 'rgba(123, 44, 191, 0.2)',
                                        padding: '0.5rem 0.75rem',
                                        fontSize: '0.875rem',
                                        border: '1px solid var(--secondary)'
                                    }}
                                    onClick={() => handleSimulateCoin(denom)}
                                    whileTap={{ scale: 0.9 }}
                                    disabled={totalInserted + denom > MAX_AMOUNT}
                                >
                                    ₱{denom}
                                </motion.button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                    <motion.button
                        className="btn btn-danger touch-target"
                        style={{ flex: 1 }}
                        onClick={handleCancel}
                        whileTap={{ scale: 0.95 }}
                    >
                        Kanselahon
                    </motion.button>
                    <motion.button
                        className="btn btn-success touch-target"
                        style={{ flex: 2 }}
                        onClick={handleProceed}
                        disabled={totalInserted < MIN_AMOUNT || isOverMax}
                        whileTap={{ scale: 0.95 }}
                    >
                        Dayunon ang ₱{currentNetAmount.toLocaleString()} →
                    </motion.button>
                </div>

                {/* Fee Calculation Display */}
                {totalInserted > 0 && (
                    <div style={{
                        background: 'rgba(255, 255, 255, 0.05)',
                        borderRadius: '12px',
                        padding: '1rem',
                        marginTop: '0.5rem',
                    }}>
                        <table style={{
                            width: '100%',
                            fontSize: '0.85rem',
                            color: 'var(--gray)',
                            borderCollapse: 'collapse',
                        }}>
                            <tbody>
                                <tr>
                                    <td style={{ textAlign: 'left', padding: '0.25rem 0' }}>Gisulod (Inserted):</td>
                                    <td style={{ textAlign: 'right', color: 'white' }}>₱{totalInserted.toLocaleString()}</td>
                                </tr>
                                {feePercent > 0 && (
                                    <tr>
                                        <td style={{ textAlign: 'left', padding: '0.25rem 0' }}>Fee ({feePercent}%):</td>
                                        <td style={{ textAlign: 'right', color: 'var(--warning)' }}>
                                            -₱{(totalInserted * feePercent / 100).toFixed(2)}
                                        </td>
                                    </tr>
                                )}
                                <tr style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                                    <td style={{ textAlign: 'left', padding: '0.5rem 0 0.25rem', fontWeight: 'bold' }}>
                                        Makuha Nimo (Net):
                                    </td>
                                    <td style={{ textAlign: 'right', fontWeight: 'bold', fontSize: '1.1rem', color: 'var(--success)' }}>
                                        ₱{currentNetAmount.toLocaleString()}
                                    </td>
                                </tr>
                            </tbody>
                        </table>

                        {/* Overpayment note if they exceeded target */}
                        {targetAmount > 0 && totalInserted > targetAmount && (
                            <p style={{
                                fontSize: '0.75rem',
                                color: 'var(--info)',
                                marginTop: '0.5rem',
                                textAlign: 'center',
                            }}>
                                ℹ️ Sobra ka og ₱{totalInserted - targetAmount}. Mahimong dugang cash-in kini.
                            </p>
                        )}
                    </div>
                )}
            </motion.div>

            {/* Short Payment Modal */}
            <ShortPaymentModal
                isOpen={showShortPaymentModal}
                shortAmount={Math.max(0, MIN_AMOUNT - currentNetAmount)}
                insertedAmount={totalInserted}
                requiredAmount={targetAmount > 0 ? targetAmount : Math.ceil(MIN_AMOUNT / (1 - feePercent / 100))}
                adjustedNetAmount={currentNetAmount}
                graceSeconds={GRACE_PERIOD_SECONDS}
                onInsertMore={handleInsertMore}
                onAcceptReduced={handleAcceptReduced}
                onCancel={handleModalCancel}
            />

            {/* Agent PIN Modal */}
            <PinModal
                isOpen={showPinModal}
                onConfirm={handlePinConfirm}
                onCancel={handlePinCancel}
            />

            {/* Timeout Warning Modal */}
            <TimeoutWarningModal
                show={showWarning}
                countdown={countdown}
                onDismiss={dismissWarning}
            />
        </div>
    );
}

export default CashInsertScreen;

