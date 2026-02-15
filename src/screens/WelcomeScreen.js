import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import jakerLogo from '../assets/jaker_logo.png';
import gLogo from '../assets/g_logo.png';

function WelcomeScreen() {
    const navigate = useNavigate();
    const { startSession } = useKiosk();
    const [chargeFee, setChargeFee] = React.useState(null);

    useEffect(() => {
        // Auto-start session when page loads
        startSession();

        // Fetch settings
        fetch('http://localhost:8000/api/kiosk/settings')
            .then(res => res.json())
            .then(data => {
                if (data.charge_fee) setChargeFee(data.charge_fee);
            })
            .catch(err => console.error('Failed to load settings', err));
    }, [startSession]);

    const handleStart = async () => {
        await startSession();
        navigate('/services');
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="text-center"
            >
                <div className="logo-container">
                    {/* Fixed logo imports */}

                    <img
                        src={jakerLogo}
                        alt="Jaker Logo"
                        className="brand-logo jaker-logo"
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "https://via.placeholder.com/150/2ecc71/ffffff?text=JAKER"; // Fallback
                        }}
                    />
                    <img
                        src={gLogo}
                        alt="G Logo"
                        className="brand-logo gcash-logo"
                        onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = "https://via.placeholder.com/150/3498db/ffffff?text=G"; // Fallback
                        }}
                    />
                </div>

                <motion.div
                    animate={{
                        scale: [1, 1.05, 1],
                        opacity: [0.9, 1, 0.9]
                    }}
                    transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeInOut"
                    }}
                >
                    <h1
                        style={{ marginBottom: '1rem', fontWeight: 'bold', textShadow: '0 2px 10px rgba(0,0,0,0.2)', cursor: 'default' }}
                        onDoubleClick={() => navigate('/identify')}
                    >
                        Automatic Cash-In
                    </h1>
                </motion.div>

                <motion.h2
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                    style={{
                        marginBottom: '1rem',
                        color: '#f1c40f', // Warning/Gold color for emphasis
                        fontWeight: '800',
                        fontSize: '1.5rem',
                        textTransform: 'uppercase',
                        letterSpacing: '1px',
                        textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                    }}
                >
                    "CASH-IN NA PARA MOPALDO KA."
                </motion.h2>

                <p style={{
                    fontSize: '1.2rem',
                    color: 'var(--text-main)',
                    marginBottom: '3rem',
                    opacity: 0.9
                }}>
                    Mag-Cash In o Mag-Load sa imong paboritong Networks
                </p>

                <motion.button
                    className="btn btn-primary btn-lg"
                    onClick={handleStart}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    style={{ minWidth: '300px', boxShadow: '0 0 20px rgba(46, 204, 113, 0.6)' }}
                >
                    PISLITA ARON MAGSUGOD
                </motion.button>

                <div style={{ marginTop: '4rem', color: 'var(--text-muted)' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                        {['20', '50', '100', '200', '500', '1000'].map(val => (
                            <span key={val} style={{
                                background: 'rgba(255,255,255,0.1)',
                                padding: '0.2rem 0.5rem',
                                borderRadius: '5px',
                                fontSize: '0.9rem'
                            }}>₱{val}</span>
                        ))}
                    </div>
                    <p style={{ marginTop: '1rem', fontSize: '0.875rem', opacity: 0.7 }}>
                        24/7 Self-Service {chargeFee ? `• Service Fee: ${chargeFee}%` : ''}
                    </p>
                </div>
            </motion.div>
        </div>
    );
}

export default WelcomeScreen;
