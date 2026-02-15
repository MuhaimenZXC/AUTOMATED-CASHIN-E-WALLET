import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

function OutOfServiceScreen({ message = 'Kiosk is temporarily unavailable', onRetry }) {
    const navigate = useNavigate();

    const handleRetry = () => {
        if (onRetry) {
            onRetry();
        } else {
            navigate('/');
        }
    };

    return (
        <div className="screen" style={{ background: 'linear-gradient(135deg, #2c3e50, #1a1a2e)' }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
                style={{ maxWidth: '600px' }}
            >
                {/* Warning Icon */}
                <motion.div
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    style={{
                        fontSize: '6rem',
                        marginBottom: '2rem',
                        filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))'
                    }}
                >
                    ⚠️
                </motion.div>

                <h1 style={{
                    fontSize: '2.5rem',
                    color: '#f39c12',
                    marginBottom: '1rem',
                    textShadow: '0 2px 4px rgba(0,0,0,0.3)'
                }}>
                    Out of Service
                </h1>

                <p style={{
                    fontSize: '1.3rem',
                    color: 'rgba(255,255,255,0.8)',
                    marginBottom: '2rem',
                    lineHeight: 1.6
                }}>
                    {message}
                </p>

                <p style={{
                    fontSize: '1rem',
                    color: 'rgba(255,255,255,0.6)',
                    marginBottom: '3rem'
                }}>
                    Palihug sulayi pag-usab o kontaka ang support.
                </p>

                <motion.button
                    className="btn btn-primary btn-lg touch-target"
                    onClick={handleRetry}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    style={{ minWidth: '250px' }}
                >
                    🔄 Sulayi Pag-usab
                </motion.button>

                <div style={{
                    marginTop: '3rem',
                    padding: '1rem',
                    background: 'rgba(255,255,255,0.05)',
                    borderRadius: '10px',
                    fontSize: '0.9rem',
                    color: 'rgba(255,255,255,0.5)'
                }}>
                    <p>📞 Support Hotline: 0917-XXX-XXXX</p>
                    <p style={{ marginTop: '0.5rem' }}>Kiosk ID: KIOSK-001</p>
                </div>
            </motion.div>
        </div>
    );
}

export default OutOfServiceScreen;
