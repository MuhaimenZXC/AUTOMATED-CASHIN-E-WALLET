import React, { useEffect, useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import soundManager from '../utils/soundManager';

/**
 * Short Payment Modal - Enhanced with Accessibility & UX Improvements
 * Shows when customer has inserted less than required amount.
 * Features: Audio feedback, extend time option, large touch targets, ARIA support
 */
function ShortPaymentModal({
    isOpen,
    shortAmount,
    insertedAmount,
    requiredAmount = 0, // Total needed for target net amount
    adjustedNetAmount,
    graceSeconds = 60,
    onInsertMore,
    onAcceptReduced,
    onCancel,
}) {
    const [countdown, setCountdown] = useState(graceSeconds);
    const [isPaused, setIsPaused] = useState(false);
    const [hasPlayedWarning, setHasPlayedWarning] = useState(false);
    const previousInserted = useRef(insertedAmount);

    // Reset countdown when modal opens
    useEffect(() => {
        if (isOpen) {
            setCountdown(graceSeconds);
            setIsPaused(false);
            setHasPlayedWarning(false);
            previousInserted.current = insertedAmount;
        }
    }, [isOpen, graceSeconds, insertedAmount]);

    // Detect when more money is inserted during grace period
    useEffect(() => {
        if (isOpen && insertedAmount > previousInserted.current) {
            // Money was just inserted!
            soundManager.graceMoneyAdded();
            previousInserted.current = insertedAmount;

            // Check if target is now reached
            if (requiredAmount > 0 && insertedAmount >= requiredAmount) {
                soundManager.targetReached();
                onAcceptReduced?.(); // Will process with full amount now
            }
        }
    }, [isOpen, insertedAmount, requiredAmount, onAcceptReduced]);

    // Countdown timer with audio feedback
    useEffect(() => {
        if (!isOpen || isPaused || countdown <= 0) return;

        const timer = setInterval(() => {
            setCountdown((prev) => {
                if (prev <= 1) {
                    onAcceptReduced?.();
                    return 0;
                }

                // Audio feedback at intervals
                if (prev === 11) {
                    soundManager.countdownWarning();
                    setHasPlayedWarning(true);
                } else if (prev % 10 === 0 && prev > 10) {
                    soundManager.countdownTick();
                } else if (prev <= 5 && prev > 1) {
                    // Final 5 seconds - tick each second
                    soundManager.countdownTick();
                }

                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [isOpen, isPaused, countdown, onAcceptReduced]);

    // Extend time by 30 seconds
    const handleExtendTime = useCallback(() => {
        setCountdown(prev => Math.min(prev + 30, graceSeconds));
        setHasPlayedWarning(false);
        soundManager.click();
    }, [graceSeconds]);

    // Keyboard navigation
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            switch (e.key) {
                case 'Enter':
                    onAcceptReduced?.();
                    break;
                case 'Escape':
                    onCancel?.();
                    break;
                case ' ':
                    handleExtendTime();
                    e.preventDefault();
                    break;
                default:
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onAcceptReduced, onCancel, handleExtendTime]);

    if (!isOpen) return null;

    const progress = (countdown / graceSeconds) * 100;
    const progressToTarget = requiredAmount > 0
        ? Math.min(100, (insertedAmount / requiredAmount) * 100)
        : 100;
    const isUrgent = countdown <= 10;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                role="dialog"
                aria-modal="true"
                aria-labelledby="short-payment-title"
                aria-describedby="short-payment-desc"
                style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0, 0, 0, 0.9)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000,
                }}
            >
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className="glass-card"
                    style={{
                        maxWidth: '550px',
                        width: '95%',
                        textAlign: 'center',
                        padding: '2rem',
                    }}
                >
                    {/* Warning Icon */}
                    <motion.div
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ repeat: Infinity, duration: isUrgent ? 0.5 : 1.5 }}
                        style={{ fontSize: '4rem', marginBottom: '1rem' }}
                        aria-hidden="true"
                    >
                        {isUrgent ? '🚨' : '⚠️'}
                    </motion.div>

                    {/* Title */}
                    <h2
                        id="short-payment-title"
                        style={{
                            fontSize: '1.75rem',
                            marginBottom: '0.5rem',
                            color: isUrgent ? 'var(--danger)' : 'var(--warning)'
                        }}
                    >
                        Kulang ang Kwarta
                    </h2>
                    <p
                        id="short-payment-desc"
                        style={{ color: 'var(--gray)', marginBottom: '1rem' }}
                    >
                        Kulang og ₱{shortAmount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                    </p>

                    {/* Progress to Target Bar */}
                    {requiredAmount > 0 && (
                        <div style={{ marginBottom: '1.5rem' }}>
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontSize: '0.75rem',
                                color: 'var(--gray)',
                                marginBottom: '0.25rem',
                            }}>
                                <span>₱0</span>
                                <span>Target: ₱{requiredAmount.toLocaleString()}</span>
                            </div>
                            <div style={{
                                height: '12px',
                                background: 'rgba(255,255,255,0.1)',
                                borderRadius: '6px',
                                overflow: 'hidden',
                            }}>
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${progressToTarget}%` }}
                                    style={{
                                        height: '100%',
                                        background: progressToTarget >= 100
                                            ? 'var(--success)'
                                            : 'linear-gradient(90deg, var(--warning), var(--secondary))',
                                        borderRadius: '6px',
                                    }}
                                />
                            </div>
                            <div style={{
                                fontSize: '0.75rem',
                                color: 'var(--gray)',
                                marginTop: '0.25rem',
                            }}>
                                {progressToTarget.toFixed(0)}% sa target
                            </div>
                        </div>
                    )}

                    {/* Countdown Circle */}
                    <div style={{
                        position: 'relative',
                        width: '140px',
                        height: '140px',
                        margin: '0 auto 1.5rem',
                    }}>
                        <svg width="140" height="140" style={{ transform: 'rotate(-90deg)' }}>
                            <circle
                                cx="70"
                                cy="70"
                                r="62"
                                fill="none"
                                stroke="rgba(255,255,255,0.1)"
                                strokeWidth="10"
                            />
                            <circle
                                cx="70"
                                cy="70"
                                r="62"
                                fill="none"
                                stroke={isUrgent ? 'var(--danger)' : 'var(--warning)'}
                                strokeWidth="10"
                                strokeLinecap="round"
                                strokeDasharray={`${2 * Math.PI * 62}`}
                                strokeDashoffset={`${2 * Math.PI * 62 * (1 - progress / 100)}`}
                                style={{ transition: 'stroke-dashoffset 1s linear' }}
                            />
                        </svg>
                        <div style={{
                            position: 'absolute',
                            top: '50%',
                            left: '50%',
                            transform: 'translate(-50%, -50%)',
                            fontSize: '2.5rem',
                            fontWeight: 'bold',
                            color: isUrgent ? 'var(--danger)' : 'var(--warning)',
                        }}>
                            {countdown}s
                        </div>
                    </div>

                    {/* Extend Time Button */}
                    <motion.button
                        onClick={handleExtendTime}
                        whileTap={{ scale: 0.95 }}
                        style={{
                            background: 'rgba(0, 174, 239, 0.2)',
                            border: '1px solid var(--info)',
                            color: 'var(--info)',
                            padding: '0.5rem 1rem',
                            borderRadius: '8px',
                            fontSize: '0.8rem',
                            marginBottom: '1rem',
                            cursor: 'pointer',
                        }}
                        aria-label="Extend time by 30 seconds"
                    >
                        ⏱️ +30 segundos (Space key)
                    </motion.button>

                    {/* Info Box */}
                    <div style={{
                        background: 'rgba(255, 165, 2, 0.1)',
                        border: '1px solid var(--warning)',
                        borderRadius: '12px',
                        padding: '1rem',
                        marginBottom: '1.5rem',
                    }}>
                        <p style={{ fontSize: '1rem', color: 'var(--gray)', marginBottom: '0.5rem' }}>
                            Imong gisulod: <strong style={{ color: 'white', fontSize: '1.25rem' }}>₱{insertedAmount.toLocaleString()}</strong>
                        </p>
                        <p style={{ fontSize: '1rem', color: 'var(--gray)' }}>
                            Makuha nimo: <strong style={{ color: 'var(--success)', fontSize: '1.25rem' }}>₱{adjustedNetAmount.toLocaleString()}</strong>
                        </p>
                    </div>

                    {/* Action Buttons - Large Touch Targets */}
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                        <motion.button
                            className="btn"
                            style={{
                                flex: '1 1 40%',
                                minHeight: '60px', // Large touch target
                                minWidth: '120px',
                                fontSize: '1rem',
                                background: 'rgba(255, 82, 82, 0.2)',
                                border: '2px solid var(--danger)',
                                color: 'var(--danger)',
                            }}
                            onClick={onCancel}
                            whileTap={{ scale: 0.95 }}
                            aria-label="Cancel transaction"
                        >
                            ❌ Kanselahon
                        </motion.button>
                        <motion.button
                            className="btn btn-success"
                            style={{
                                flex: '2 1 55%',
                                minHeight: '60px', // Large touch target
                                fontSize: '1.1rem',
                                fontWeight: 'bold',
                            }}
                            onClick={onAcceptReduced}
                            whileTap={{ scale: 0.95 }}
                            aria-label={`Accept reduced amount of ${adjustedNetAmount} pesos`}
                        >
                            ✓ Dayonon ₱{adjustedNetAmount.toLocaleString()}
                        </motion.button>
                    </div>

                    {/* Still accepting indicator */}
                    <motion.div
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        style={{
                            marginTop: '1.5rem',
                            padding: '1rem',
                            background: 'rgba(0, 191, 114, 0.15)',
                            borderRadius: '12px',
                            fontSize: '0.9rem',
                            color: 'var(--success)',
                            border: '1px solid rgba(0, 191, 114, 0.3)',
                        }}
                        role="status"
                        aria-live="polite"
                    >
                        💵 Pwede pa ka magsulod og kwarta...
                    </motion.div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

export default ShortPaymentModal;
