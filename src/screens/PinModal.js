import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

function PinModal({ isOpen, onConfirm, onCancel }) {
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setPin('');
            setError('');
        }
    }, [isOpen]);

    const handleNumberClick = (num) => {
        if (pin.length < 6) {
            setPin(prev => prev + num);
            setError('');
        }
    };

    const handleBackspace = () => {
        setPin(prev => prev.slice(0, -1));
        setError('');
    };

    const handleClear = () => {
        setPin('');
        setError('');
    };

    const handleSubmit = () => {
        if (pin.length === 0) {
            setError('Please enter PIN');
            return;
        }
        onConfirm(pin);
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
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
            >
                <motion.div
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className="glass-card"
                    style={{
                        maxWidth: '400px',
                        width: '90%',
                        textAlign: 'center',
                        padding: '2rem',
                    }}
                >
                    <h2 style={{ marginBottom: '1.5rem', color: 'var(--light)' }}>
                        🔐 Agent PIN Required
                    </h2>

                    {/* PIN Display */}
                    <div style={{
                        background: 'rgba(255, 255, 255, 0.1)',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        borderRadius: '12px',
                        padding: '1rem',
                        marginBottom: '1.5rem',
                        fontSize: '2rem',
                        letterSpacing: '0.5rem',
                        height: '60px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}>
                        {pin.split('').map(() => '•').join('')}
                    </div>

                    {error && <p style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</p>}

                    {/* Numpad */}
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, 1fr)',
                        gap: '1rem',
                        marginBottom: '1.5rem',
                    }}>
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                            <button
                                key={num}
                                className="btn touch-target"
                                style={{
                                    aspectRatio: '1',
                                    fontSize: '1.5rem',
                                    background: 'rgba(255,255,255,0.1)',
                                    border: '1px solid rgba(255,255,255,0.2)',
                                }}
                                onClick={() => handleNumberClick(num)}
                            >
                                {num}
                            </button>
                        ))}
                        <button
                            className="btn touch-target"
                            style={{
                                aspectRatio: '1',
                                fontSize: '1.2rem',
                                background: 'rgba(231, 76, 60, 0.2)',
                                border: '1px solid var(--danger)',
                                color: 'var(--danger)',
                            }}
                            onClick={handleClear}
                        >
                            C (Clear)
                        </button>
                        <button
                            className="btn touch-target"
                            style={{
                                aspectRatio: '1',
                                fontSize: '1.5rem',
                                background: 'rgba(255,255,255,0.1)',
                                border: '1px solid rgba(255,255,255,0.2)',
                            }}
                            onClick={() => handleNumberClick(0)}
                        >
                            0
                        </button>
                        <button
                            className="btn touch-target"
                            style={{
                                aspectRatio: '1',
                                fontSize: '1.5rem',
                                background: 'rgba(255,255,255,0.1)',
                                border: '1px solid rgba(255,255,255,0.2)',
                            }}
                            onClick={handleBackspace}
                        >
                            ⌫
                        </button>
                    </div>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button
                            className="btn touch-target"
                            style={{
                                flex: 1,
                                background: 'rgba(231, 76, 60, 0.2)',
                                border: '1px solid var(--danger)',
                                color: 'var(--danger)',
                            }}
                            onClick={onCancel}
                        >
                            Cancel
                        </button>
                        <button
                            className="btn btn-success touch-target"
                            style={{ flex: 1 }}
                            onClick={handleSubmit}
                        >
                            Confirm
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}

export default PinModal;
