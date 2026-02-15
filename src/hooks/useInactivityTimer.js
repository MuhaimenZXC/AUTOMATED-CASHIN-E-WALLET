import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import soundManager from '../utils/soundManager';

/**
 * Enhanced Inactivity Timer Hook with Warning Modal
 * Shows warning at 30 seconds before timeout, plays audio, logs abandonment
 */

const WARNING_BEFORE_TIMEOUT = 30000; // Show warning 30 seconds before timeout

export function useInactivityTimer(timeoutMs = 60000, enabled = true) {
    const navigate = useNavigate();
    const location = useLocation();
    const { reset, sessionId, totalInserted } = useKiosk();
    const [showWarning, setShowWarning] = useState(false);
    const [countdown, setCountdown] = useState(30);
    const timeoutRef = useRef(null);
    const warningRef = useRef(null);
    const countdownRef = useRef(null);

    // Log abandoned session to backend
    const logAbandonedSession = useCallback(async () => {
        if (!sessionId) return;

        try {
            await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000/api'}/kiosk/log-abandonment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    session_id: sessionId,
                    screen: location.pathname,
                    inserted_amount: totalInserted || 0,
                    abandoned_at: new Date().toISOString(),
                }),
            });
        } catch (error) {
            console.log('Could not log abandoned session:', error);
        }
    }, [sessionId, location.pathname, totalInserted]);

    // Handle timeout - reset and go home
    const handleTimeout = useCallback(() => {
        console.log('Inactivity timeout - resetting kiosk');
        setShowWarning(false);
        logAbandonedSession();
        reset();
        navigate('/');
    }, [reset, navigate, logAbandonedSession]);

    // Reset all timers
    const resetTimer = useCallback(() => {
        // Clear existing timers
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        if (warningRef.current) clearTimeout(warningRef.current);
        if (countdownRef.current) clearInterval(countdownRef.current);

        setShowWarning(false);
        setCountdown(30);

        if (!enabled) return;

        // Set warning timer (shows 30s before end)
        const warningTime = Math.max(0, timeoutMs - WARNING_BEFORE_TIMEOUT);
        warningRef.current = setTimeout(() => {
            setShowWarning(true);
            soundManager.warning?.() || soundManager.countdownWarning?.();

            // Start countdown
            let count = Math.floor(WARNING_BEFORE_TIMEOUT / 1000);
            setCountdown(count);

            countdownRef.current = setInterval(() => {
                count--;
                setCountdown(count);

                if (count <= 5 && count > 0) {
                    soundManager.countdownTick?.();
                }

                if (count <= 0) {
                    clearInterval(countdownRef.current);
                }
            }, 1000);
        }, warningTime);

        // Set final timeout
        timeoutRef.current = setTimeout(handleTimeout, timeoutMs);
    }, [timeoutMs, enabled, handleTimeout]);

    // Handle user activity (dismiss warning, reset timers)
    const handleActivity = useCallback(() => {
        resetTimer();
    }, [resetTimer]);

    // Setup event listeners
    useEffect(() => {
        if (!enabled) return;

        const events = ['mousedown', 'mousemove', 'keydown', 'touchstart', 'click'];

        resetTimer();

        events.forEach(event => document.addEventListener(event, handleActivity));

        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            if (warningRef.current) clearTimeout(warningRef.current);
            if (countdownRef.current) clearInterval(countdownRef.current);
            events.forEach(event => document.removeEventListener(event, handleActivity));
        };
    }, [enabled, resetTimer, handleActivity]);

    return {
        resetTimer,
        showWarning,
        countdown,
        dismissWarning: handleActivity
    };
}

/**
 * Timeout Warning Modal Component
 * Shows "Naa pa ka?" warning with countdown
 */
export function TimeoutWarningModal({ show, countdown, onDismiss }) {
    if (!show) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="timeout-title"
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
                    zIndex: 2000,
                }}
                onClick={onDismiss}
            >
                <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: [1, 1.02, 1] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="glass-card"
                    style={{
                        maxWidth: '450px',
                        textAlign: 'center',
                        padding: '2.5rem',
                    }}
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* Animated Icon */}
                    <motion.div
                        animate={{ scale: [1, 1.2, 1], rotate: [0, 5, -5, 0] }}
                        transition={{ repeat: Infinity, duration: 0.5 }}
                        style={{ fontSize: '4rem', marginBottom: '1rem' }}
                    >
                        👋
                    </motion.div>

                    <h2
                        id="timeout-title"
                        style={{ fontSize: '2rem', marginBottom: '0.5rem', color: 'var(--warning)' }}
                    >
                        Naa pa ka?
                    </h2>
                    <p style={{ color: 'var(--gray)', marginBottom: '1.5rem' }}>
                        Are you still there?
                    </p>

                    {/* Countdown */}
                    <div style={{
                        fontSize: '3.5rem',
                        fontWeight: 'bold',
                        color: countdown <= 10 ? 'var(--danger)' : 'var(--warning)',
                        marginBottom: '1.5rem',
                    }}>
                        {countdown}s
                    </div>

                    <p style={{ fontSize: '0.9rem', color: 'var(--gray)', marginBottom: '1.5rem' }}>
                        I-reset ang kiosk kung walay activity.
                    </p>

                    {/* Continue Button */}
                    <motion.button
                        className="btn btn-primary"
                        onClick={onDismiss}
                        whileTap={{ scale: 0.95 }}
                        style={{
                            width: '100%',
                            minHeight: '60px',
                            fontSize: '1.25rem',
                        }}
                        aria-label="Continue transaction"
                    >
                        ✓ Oo, Padayon Ko
                    </motion.button>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

export default useInactivityTimer;
