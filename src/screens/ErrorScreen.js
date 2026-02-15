import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import soundManager from '../utils/soundManager';

function ErrorScreen() {
    const navigate = useNavigate();
    const { error, totalInserted, reset } = useKiosk();

    // Play error sound on mount
    useEffect(() => {
        soundManager.error();
    }, []);

    const handleRetry = () => {
        navigate('/cash');
    };

    const handleCancel = () => {
        reset();
        navigate('/');
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
            >
                {/* Error Animation */}
                <motion.div
                    className="error-icon"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                >
                    <span style={{ fontSize: '3rem' }}>✕</span>
                </motion.div>

                <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', color: 'var(--danger)' }}>
                    Pakyas ang Transaksyon
                </h1>
                <p className="text-gray" style={{ marginBottom: '2rem', maxWidth: '400px' }}>
                    {error || 'Naay problema sa pag-proseso sa imong transaksyon'}
                </p>

                {/* Refund Notice */}
                {totalInserted > 0 && (
                    <div className="glass-card" style={{
                        marginBottom: '2rem',
                        background: 'rgba(255, 71, 87, 0.1)',
                        border: '1px solid var(--danger)'
                    }}>
                        <h3 style={{ marginBottom: '1rem' }}>⚠️ Ibalik ang Kwarta</h3>
                        <p>Total Inserted: <strong className="text-primary">₱{totalInserted.toLocaleString()}</strong></p>
                        <p className="text-gray" style={{ marginTop: '0.5rem', fontSize: '0.875rem' }}>
                            Palihog kuhaa ang imong refund o kontaka ang support.
                        </p>
                    </div>
                )}

                {/* Error Details */}
                <div className="glass-card" style={{ marginBottom: '2rem', padding: '1.5rem' }}>
                    <h4 style={{ marginBottom: '0.5rem' }}>Nagkinahanglan og Tabang?</h4>
                    <p className="text-gray" style={{ fontSize: '0.875rem' }}>
                        Kontaka ang Support: <strong>+63 9XX XXX XXXX</strong>
                    </p>
                    <p className="text-gray" style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
                        Error Code: <code style={{
                            background: 'rgba(255,255,255,0.1)',
                            padding: '0.25rem 0.5rem',
                            borderRadius: '4px'
                        }}>ERR-TXN-001</code>
                    </p>
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                    <motion.button
                        className="btn touch-target"
                        style={{ background: 'var(--glass)', minWidth: '150px' }}
                        onClick={handleCancel}
                        whileTap={{ scale: 0.95 }}
                    >
                        Kanselahon
                    </motion.button>
                    <motion.button
                        className="btn btn-primary touch-target"
                        style={{ minWidth: '200px' }}
                        onClick={handleRetry}
                        whileTap={{ scale: 0.95 }}
                    >
                        Suwayi Usab
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
}

export default ErrorScreen;
