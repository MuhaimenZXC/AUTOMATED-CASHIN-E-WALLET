import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';

/**
 * Amount Preview Screen
 * Shows pre-calculated amounts with fees before customer starts inserting money.
 * Helps prevent short payments by showing exactly what's needed.
 */

// Common cash-in amounts with pre-calculated required insertions
const PRESET_AMOUNTS = [50, 100, 200, 300, 500, 1000];

function AmountPreviewScreen() {
    const navigate = useNavigate();
    const { walletType, accountNumber, settings, setTargetAmount } = useKiosk();

    const feePercent = settings?.charge_fee || 0;

    // Calculate required insertion for each preset amount
    const presetOptions = useMemo(() => {
        return PRESET_AMOUNTS.map(amount => {
            // required = amount / (1 - fee/100)
            const required = Math.ceil(amount / (1 - feePercent / 100));
            const fee = required - amount;
            return { netAmount: amount, required, fee };
        });
    }, [feePercent]);

    const walletNames = {
        gcash: 'GCash',
        maya: 'Maya',
        globe: 'Globe Load',
        smart: 'Smart Load',
        tm: 'TM Load',
        tnt: 'TNT Load',
        dito: 'DITO Load'
    };

    const handleSelectAmount = (option) => {
        // Set target amount so CashInsertScreen knows what's needed
        setTargetAmount?.(option.required);
        navigate('/cash-insert');
    };

    const handleCustomAmount = () => {
        setTargetAmount?.(0); // No preset target
        navigate('/cash-insert');
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
                style={{ maxWidth: '800px', width: '100%' }}
            >
                <h2 style={{ fontSize: '1.75rem', marginBottom: '0.5rem' }}>
                    💰 Pila ang Imong I-Cash In?
                </h2>
                <p className="text-gray" style={{ marginBottom: '0.5rem' }}>
                    {walletNames[walletType] || walletType} • {accountNumber}
                </p>

                {feePercent > 0 && (
                    <p style={{
                        fontSize: '0.8rem',
                        color: 'var(--warning)',
                        marginBottom: '0.75rem'
                    }}>
                        ⚠️ {feePercent}% service fee ang ma-charge
                    </p>
                )}

                {/* No Change Warning */}
                <div style={{
                    background: 'rgba(231, 76, 60, 0.1)',
                    border: '1px solid var(--danger)',
                    borderRadius: '10px',
                    padding: '0.6rem 1rem',
                    marginBottom: '1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                }}>
                    <span>🚫</span>
                    <p style={{ fontSize: '0.75rem', color: 'var(--danger)', margin: 0 }}>
                        <strong>Walay Sukli</strong> — Gamita ang coins para exact amount. Sobra = dugang cash-in.
                    </p>
                </div>

                {/* Preset Amount Grid */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '1rem',
                    marginBottom: '1.5rem'
                }}>
                    {presetOptions.map((option) => (
                        <motion.button
                            key={option.netAmount}
                            className="btn"
                            onClick={() => handleSelectAmount(option)}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            style={{
                                background: 'rgba(0, 191, 114, 0.1)',
                                border: '2px solid var(--success)',
                                padding: '1.25rem',
                                borderRadius: '16px',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                gap: '0.5rem',
                                minHeight: '100px',
                            }}
                            aria-label={`Cash in ${option.netAmount} pesos, requires ${option.required} pesos insertion`}
                        >
                            <span style={{
                                fontSize: '1.5rem',
                                fontWeight: 'bold',
                                color: 'var(--success)'
                            }}>
                                ₱{option.netAmount.toLocaleString()}
                            </span>
                            <span style={{
                                fontSize: '0.75rem',
                                color: 'var(--gray)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center'
                            }}>
                                <span>Isulod: ₱{option.required.toLocaleString()}</span>
                                {option.fee > 0 && (
                                    <span style={{ color: 'var(--warning)' }}>
                                        (Fee: ₱{option.fee})
                                    </span>
                                )}
                            </span>
                        </motion.button>
                    ))}
                </div>

                {/* Custom Amount Option */}
                <motion.button
                    className="btn"
                    onClick={handleCustomAmount}
                    whileTap={{ scale: 0.98 }}
                    style={{
                        width: '100%',
                        background: 'rgba(123, 44, 191, 0.1)',
                        border: '2px dashed var(--secondary)',
                        padding: '1rem',
                        marginBottom: '1.5rem',
                    }}
                    aria-label="Enter custom amount"
                >
                    ✏️ Lain nga Amount (Custom)
                </motion.button>

                {/* Info Box */}
                <div style={{
                    background: 'rgba(0, 174, 239, 0.1)',
                    border: '1px solid var(--info)',
                    borderRadius: '12px',
                    padding: '1rem',
                    marginBottom: '1.5rem',
                }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--gray)', margin: 0 }}>
                        💡 <strong>Tip:</strong> Pilia ang amount para makita kung pila ang exact nga isulod.
                        Kung kulang ang imong kwarta, pwede gihapon mo magpadayon gamit ang mas gamay nga amount.
                    </p>
                </div>

                {/* Back Button */}
                <motion.button
                    className="btn btn-danger"
                    onClick={() => navigate(-1)}
                    whileTap={{ scale: 0.95 }}
                    style={{ width: '100%' }}
                    aria-label="Go back"
                >
                    ← Balik
                </motion.button>
            </motion.div>
        </div>
    );
}

export default AmountPreviewScreen;
