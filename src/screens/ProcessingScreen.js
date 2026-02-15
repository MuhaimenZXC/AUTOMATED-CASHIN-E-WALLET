import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';

function ProcessingScreen() {
    const navigate = useNavigate();
    const location = useLocation();
    const { processTransaction, walletType, accountNumber, totalInserted } = useKiosk();

    useEffect(() => {
        const process = async () => {
            const agentPin = location.state?.agentPin;
            const result = await processTransaction(agentPin);

            // Wait a moment for UX
            await new Promise(resolve => setTimeout(resolve, 500));

            if (result.success) {
                navigate('/success');
            } else {
                navigate('/error');
            }
        };

        process();
    }, [processTransaction, navigate, location.state]);

    const walletNames = {
        gcash: 'GCash',
        maya: 'Maya',
        school_ewallet: 'School Wallet'
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
            >
                <div className="spinner" />

                <h2 style={{ fontSize: '2rem', marginBottom: '1rem' }}>
                    Giproseso pa ang Transaksyon
                </h2>

                <motion.p
                    className="text-gray"
                    animate={{ opacity: [0.5, 1, 0.5] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                >
                    Palihog paghuwat samtang giproseso...
                </motion.p>

                <div className="glass-card" style={{
                    marginTop: '3rem',
                    display: 'inline-block',
                    padding: '1.5rem 3rem'
                }}>
                    <p style={{ marginBottom: '0.5rem' }}>
                        <strong>{walletNames[walletType]}</strong>
                    </p>
                    <p className="text-gray" style={{ marginBottom: '1rem' }}>
                        {accountNumber}
                    </p>
                    <p className="text-primary" style={{ fontSize: '2rem', fontWeight: '700' }}>
                        ₱{totalInserted.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
                    </p>
                </div>

                <div style={{ marginTop: '3rem' }}>
                    <motion.div
                        style={{
                            display: 'flex',
                            gap: '0.5rem',
                            justifyContent: 'center',
                            color: 'var(--gray)'
                        }}
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ repeat: Infinity, duration: 1.5, delay: 0 }}
                    >
                        <span>🔒 Luwas nga Koneksyon</span>
                        <span>•</span>
                        <span>🔄 Konektado sa ECPay</span>
                    </motion.div>
                </div>
            </motion.div>
        </div>
    );
}

export default ProcessingScreen;
