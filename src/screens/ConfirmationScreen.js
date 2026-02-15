import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { useInactivityTimer } from '../hooks/useInactivityTimer';
import soundManager from '../utils/soundManager';

function ConfirmationScreen() {
    const navigate = useNavigate();
    const { selectedService, selectedNetwork, accountNumber, user, settings, fetchSettings } = useKiosk();
    const [fee, setFee] = useState(0);
    const [loading, setLoading] = useState(true);

    // Auto-reset after 60 seconds of inactivity
    useInactivityTimer(60000);

    useEffect(() => {
        // Ensure settings are loaded
        const loadFee = async () => {
            let currentSettings = settings;
            if (!currentSettings.charge_fee) {
                currentSettings = await fetchSettings() || { charge_fee: 0 };
            }

            // Calculate fee
            if (currentSettings.charge_fee) {
                // If fee is a percentage or fixed amount? 
                // Based on welcome screen it was just "charge_fee". Let's assume fixed for now or 0 if undefined.
                // Or if it's a percentage, we can't calculate exact amount without input amount.
                // But usually kiosks have a fixed fee per transaction or top-up.
                // Let's assume it's a fixed fee for now based on typical kiosk logic, or just display "0" if not applicable.

                // For this specific kiosk, the previous code used `data.charge_fee`.
                setFee(parseFloat(currentSettings.charge_fee) || 0);
            }
            setLoading(false);
        };
        loadFee();
    }, [selectedService, settings, fetchSettings]);

    const handleConfirm = () => {
        soundManager.click();
        navigate('/amount-preview'); // Go to amount preview for better UX
    };

    const getServiceName = () => {
        if (selectedService === 'gcash') return 'GCash';
        if (selectedService === 'maya') return 'Maya';
        if (selectedService === 'eload') return `${selectedNetwork?.toUpperCase()} Load`;
        return selectedService;
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card"
                style={{ maxWidth: '600px', width: '100%' }}
            >
                <h2 style={{ fontSize: '2rem', marginBottom: '2rem', color: 'var(--light)' }}>
                    Kumpirmaha ang Detalye
                </h2>

                <div style={{
                    background: 'rgba(0,0,0,0.2)',
                    borderRadius: '15px',
                    padding: '2rem',
                    marginBottom: '2rem',
                    textAlign: 'left'
                }}>
                    <div className="mb-4">
                        <label className="text-gray" style={{ fontSize: '0.9rem' }}>Service</label>
                        <h3 style={{ fontSize: '1.8rem', color: 'var(--primary)' }}>{getServiceName()}</h3>
                    </div>

                    <div className="mb-4">
                        <label className="text-gray" style={{ fontSize: '0.9rem' }}>Account Number</label>
                        <h3 style={{ fontSize: '2.5rem', letterSpacing: '2px' }}>{accountNumber}</h3>
                    </div>

                    {/* Show Name if validated */}
                    {user?.name && (
                        <div className="mb-4">
                            <label className="text-gray" style={{ fontSize: '0.9rem' }}>Account Name</label>
                            <h3 style={{ fontSize: '1.5rem', color: 'var(--success)' }}>{user.name}</h3>
                        </div>
                    )}

                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '1rem', marginTop: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontSize: '1.1rem' }}>Transaction Fee:</span>
                            <span style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--warning)' }}>
                                {loading ? '...' : `₱${fee.toFixed(2)}`}
                            </span>
                        </div>
                        <p style={{ fontSize: '0.8rem', color: 'var(--gray)', marginTop: '0.5rem' }}>
                            Kini nga fee ibawas o idugang sa imong bayad.
                        </p>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button
                        className="btn btn-danger touch-target"
                        onClick={() => navigate('/enter-number')}
                        style={{ flex: 1 }}
                    >
                        Change Number
                    </button>
                    <button
                        className="btn btn-primary touch-target"
                        onClick={handleConfirm}
                        style={{ flex: 2 }}
                    >
                        Sakto, Padayon →
                    </button>
                </div>
            </motion.div>
        </div>
    );
}

export default ConfirmationScreen;
