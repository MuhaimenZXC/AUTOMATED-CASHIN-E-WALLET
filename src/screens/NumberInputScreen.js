import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { useInactivityTimer } from '../hooks/useInactivityTimer';
import soundManager from '../utils/soundManager';

function NumberInputScreen() {
    const navigate = useNavigate();
    const { selectedService, selectedNetwork, setWallet, validateAccount } = useKiosk();
    const [number, setNumber] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [accountName, setAccountName] = useState('');

    // Auto-reset after 60 seconds of inactivity
    useInactivityTimer(60000);

    useEffect(() => {
        if (!selectedService) {
            navigate('/');
        }
    }, [selectedService, navigate]);

    const getTitle = () => {
        if (selectedService === 'gcash') return 'INPUT YOUR GCASH NUMBER';
        if (selectedService === 'maya') return 'INPUT YOUR MAYA NUMBER';
        if (selectedService === 'eload') return `INPUT YOUR ${selectedNetwork?.toUpperCase()} NUMBER`;
        return 'INPUT NUMBER';
    };

    const getPlaceholder = () => {
        return "09XX XXX XXXX";
    };

    const handleNumpad = (value) => {
        soundManager.click();
        setError('');
        if (value === 'clear') {
            setNumber('');
            setAccountName('');
        } else if (value === 'back') {
            setNumber(prev => prev.slice(0, -1));
            setAccountName('');
        } else {
            if (number.length < 11) {
                setNumber(prev => prev + value);
            }
        }
    };

    const handleValidate = async () => {
        if (number.length !== 11 || !number.startsWith('09')) {
            setError('Please enter a valid 11-digit mobile number');
            return;
        }

        setLoading(true);
        // Determine wallet type for validation
        let walletType = selectedService;
        if (selectedService === 'eload') {
            walletType = selectedNetwork + '_load';
        }

        // For E-Load, we might just skip validation if backend doesn't support HLR yet
        // But let's try assuming same API endpoint
        const result = await validateAccount(walletType, number);

        if (result.success) {
            setAccountName(result.account_name || 'Verified');
            // Auto proceed? Maybe not, let user confirm name
        } else {
            // For load, maybe just proceed if validation fails but format is correct?
            // "Validation failed" might mean strict checking.
            // For now, show error.
            setError(result.message || 'Validation failed');
        }
        setLoading(false);
    };

    const handleContinue = () => {
        if (number.length !== 11) {
            setError('Invalid Number');
            return;
        }

        let walletType = selectedService;
        if (selectedService === 'eload') {
            walletType = selectedNetwork + '_load';
        }

        setWallet(walletType, number);
        navigate('/enter-amount');
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                className="glass-card"
                style={{ maxWidth: '500px', width: '100%' }}
            >
                <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
                    <h2 style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                        {getTitle()}
                    </h2>
                    <p style={{ fontSize: '1.2rem', opacity: 0.8, color: 'var(--light)' }}>
                        Palihug isulat ang imong numero sa ubos
                    </p>
                </div>

                <div className="input-group">
                    <input
                        type="text"
                        className="input-field"
                        value={number}
                        readOnly
                        placeholder={getPlaceholder()}
                        style={{ textAlign: 'center', fontSize: '2rem', letterSpacing: '4px' }}
                    />
                </div>

                {error && (
                    <p className="text-danger" style={{ textAlign: 'center', marginBottom: '1rem' }}>
                        {error}
                    </p>
                )}

                {accountName && (
                    <p className="text-success" style={{ textAlign: 'center', marginBottom: '1rem', fontSize: '1.2rem' }}>
                        ✓ {accountName}
                    </p>
                )}

                <div className="numpad" style={{ marginBottom: '2rem' }}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'back'].map((num) => (
                        <motion.button
                            key={num}
                            className="numpad-btn touch-target"
                            onClick={() => handleNumpad(String(num))}
                            whileTap={{ scale: 0.95 }}
                            style={{
                                height: '60px',
                                fontSize: '1.5rem',
                                background: num === 'clear' ? 'rgba(255,0,0,0.1)' : 'rgba(255,255,255,0.05)'
                            }}
                        >
                            {num === 'clear' ? 'CLR' : num === 'back' ? '⌫' : num}
                        </motion.button>
                    ))}
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                        className="btn touch-target"
                        onClick={() => navigate(-1)}
                        style={{ flex: 1, background: 'rgba(255,255,255,0.1)' }}
                    >
                        Back
                    </button>

                    {!accountName ? (
                        <button
                            className="btn btn-primary touch-target"
                            onClick={handleValidate}
                            disabled={loading || number.length !== 11}
                            style={{ flex: 2 }}
                        >
                            {loading ? 'Checking...' : 'Next'}
                        </button>
                    ) : (
                        <button
                            className="btn btn-primary touch-target"
                            onClick={handleContinue}
                            style={{ flex: 2, background: '#2ecc71' }}
                        >
                            Confirm →
                        </button>
                    )}
                </div>

            </motion.div>
        </div>
    );
}

export default NumberInputScreen;
