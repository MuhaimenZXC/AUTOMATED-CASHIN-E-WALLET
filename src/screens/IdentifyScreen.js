import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';

function IdentifyScreen() {
    const navigate = useNavigate();
    const { identifyUser } = useKiosk();
    const [identifier, setIdentifier] = useState('');
    // const [identifierType, setIdentifierType] = useState('mobile'); // Removed
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const handleSubmit = async () => {
        if (!identifier.trim()) {
            setError('Please enter your mobile number or student ID');
            return;
        }

        setLoading(true);
        setError('');

        const result = await identifyUser(identifier, 'mobile');

        if (result.success) {
            navigate('/wallet');
        } else {
            setError(result.message || 'Failed to identify user');
        }

        setLoading(false);
    };

    const handleNumpad = (value) => {
        if (value === 'clear') {
            setIdentifier('');
        } else if (value === 'back') {
            setIdentifier(prev => prev.slice(0, -1));
        } else {
            setIdentifier(prev => prev + value);
        }
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
                style={{ maxWidth: '600px', width: '100%' }}
            >
                <h2 style={{ fontSize: '2rem', marginBottom: '2rem' }}>
                    📱 Ibutang ang imong Mobile Number
                </h2>

                {/* Input Display */}
                <div className="input-group">
                    <input
                        type="text"
                        className="input-field"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
                        placeholder="09XX XXX XXXX"
                        maxLength={11}
                    />
                </div>

                {error && (
                    <p className="text-danger" style={{ marginBottom: '1rem' }}>
                        {error}
                    </p>
                )}

                {/* Number Pad */}
                <div className="numpad">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0, 'back'].map((num) => (
                        <motion.button
                            key={num}
                            className="numpad-btn"
                            onClick={() => handleNumpad(String(num))}
                            whileTap={{ scale: 0.9 }}
                        >
                            {num === 'clear' ? '✕' : num === 'back' ? '←' : num}
                        </motion.button>
                    ))}
                </div>

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                    <motion.button
                        className="btn"
                        style={{ flex: 1, background: 'var(--glass)' }}
                        onClick={() => navigate('/')}
                        whileTap={{ scale: 0.95 }}
                    >
                        ← Balik
                    </motion.button>
                    <motion.button
                        className="btn btn-primary"
                        style={{ flex: 2 }}
                        onClick={handleSubmit}
                        disabled={loading}
                        whileTap={{ scale: 0.95 }}
                    >
                        {loading ? 'Gisusi pa...' : 'Padayon →'}
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
}

export default IdentifyScreen;
