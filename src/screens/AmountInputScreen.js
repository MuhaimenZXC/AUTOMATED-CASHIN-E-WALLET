import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { useInactivityTimer } from '../hooks/useInactivityTimer';
import soundManager from '../utils/soundManager';

function AmountInputScreen() {
    const navigate = useNavigate();
    const { setTargetAmount, settings } = useKiosk();
    const [amountStr, setAmountStr] = useState('');
    const [fee, setFee] = useState(0);
    const [total, setTotal] = useState(0);

    // Auto-reset after 60 seconds
    useInactivityTimer(60000);

    const feePercent = settings?.charge_fee || 0;

    useEffect(() => {
        const amount = parseInt(amountStr) || 0;

        // Calculate fee and total
        // Formula: Total = Amount / (1 - fee%) rounded up? 
        // Or specific logic. Assuming: Total = Amount + Fee.
        // Actually, previous logic was: required = amount / (1 - fee/100)

        let calculatedTotal = amount;
        let calculatedFee = 0;

        if (feePercent > 0 && amount > 0) {
            // If user wants 100 in wallet, they need to insert more?
            // "Amount" here usually means "Wallet Amount".

            // Standard approach: User pays Total. Wallet receives Amount.
            // If settings say "Charge Fee", it usually means added on top.

            // Using same logic as AmountPreviewScreen:
            // required = amount / (1 - fee/100)
            calculatedTotal = Math.ceil(amount / (1 - feePercent / 100));
            calculatedFee = calculatedTotal - amount;
        }

        setFee(calculatedFee);
        setTotal(calculatedTotal);
    }, [amountStr, feePercent]);

    const handleNumpad = (value) => {
        soundManager.click();

        if (value === 'clear') {
            setAmountStr('');
        } else if (value === 'back') {
            setAmountStr(prev => prev.slice(0, -1));
        } else if (value === '00') {
            if (amountStr.length < 5 && amountStr.length > 0) {
                setAmountStr(prev => prev + '00');
            }
        } else {
            // Max limit check (e.g. 10,000)
            if (amountStr.length < 5) { // Max 99999
                setAmountStr(prev => prev + value);
            }
        }
    };

    const handleNext = () => {
        const amount = parseInt(amountStr);
        if (!amount || amount < 10) return; // Min amount check

        setTargetAmount(total); // Set the TOTAL required insertion
        navigate('/cash-insert');
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card"
                style={{
                    width: '95%',
                    maxWidth: '600px', // Wider than phone, but good for focus
                    padding: '2rem'
                }}
            >
                <h2 style={{ fontSize: '2rem', marginBottom: '1rem', textTransform: 'uppercase' }}>
                    Pila ang i-Cash In?
                </h2>

                {/* Display Screen */}
                <div style={{
                    background: 'rgba(0,0,0,0.3)',
                    borderRadius: '16px',
                    padding: '1.5rem',
                    marginBottom: '1.5rem',
                    border: '2px solid rgba(255,255,255,0.1)'
                }}>
                    <div style={{ fontSize: '1rem', color: 'var(--gray)', marginBottom: '0.5rem' }}>
                        Amount to Receive (Wallet)
                    </div>
                    <div style={{
                        fontSize: '3.5rem',
                        fontWeight: 'bold',
                        color: 'var(--primary)',
                        lineHeight: 1
                    }}>
                        ₱ {amountStr || '0'}
                    </div>

                    {fee > 0 && (
                        <div style={{
                            marginTop: '1rem',
                            paddingTop: '1rem',
                            borderTop: '1px dashed rgba(255,255,255,0.2)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '1.2rem'
                        }}>
                            <span>Service Fee:</span>
                            <span className="text-warning">+ ₱{fee}</span>
                        </div>
                    )}

                    <div style={{
                        marginTop: '0.5rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '1.5rem',
                        fontWeight: 'bold'
                    }}>
                        <span>Total Ibayad:</span>
                        <span className="text-success">₱ {total}</span>
                    </div>
                </div>

                {/* Numpad */}
                <div className="numpad" style={{ maxWidth: '100%', gap: '1rem' }}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'back'].map((num) => (
                        <motion.button
                            key={num}
                            className="numpad-btn touch-target"
                            onClick={() => handleNumpad(String(num))}
                            whileTap={{ scale: 0.95 }}
                            style={{
                                width: '100%', // Full width of grid cell
                                height: '80px',
                                fontSize: '2rem',
                                borderRadius: '16px',
                                background: num === 'clear' ? 'rgba(231, 76, 60, 0.2)' :
                                    num === 'back' ? 'rgba(255, 255, 255, 0.1)' :
                                        'rgba(255, 255, 255, 0.05)',
                                color: num === 'clear' ? 'var(--danger)' : 'white'
                            }}
                        >
                            {num === 'clear' ? 'CLR' : num === 'back' ? '⌫' : num}
                        </motion.button>
                    ))}
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                    <button
                        className="btn touch-target"
                        onClick={() => navigate(-1)}
                        style={{ flex: 1, background: 'rgba(255,255,255,0.1)' }}
                    >
                        Back
                    </button>
                    <button
                        className="btn btn-primary touch-target"
                        onClick={handleNext}
                        disabled={!amountStr || parseInt(amountStr) < 10}
                        style={{ flex: 2, fontSize: '1.5rem' }}
                    >
                        Next →
                    </button>
                </div>

            </motion.div>
        </div>
    );
}

export default AmountInputScreen;
