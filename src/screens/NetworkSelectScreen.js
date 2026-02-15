import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { useInactivityTimer } from '../hooks/useInactivityTimer';
import soundManager from '../utils/soundManager';

import globeLogo from '../assets/globe.png';
import tmLogo from '../assets/tm.png';
import smartLogo from '../assets/smart.png';
import tntLogo from '../assets/tnt.png';
import ditoLogo from '../assets/dito logo.png';

function NetworkSelectScreen() {
    const navigate = useNavigate();
    const { setNetwork } = useKiosk();

    // Auto-reset after 60 seconds of inactivity
    useInactivityTimer(60000);

    const networks = [
        { id: 'globe', name: 'Globe', color: '#053164', textColor: 'white', image: globeLogo },
        { id: 'tm', name: 'TM', color: '#E93139', textColor: 'white', image: tmLogo },
        { id: 'smart', name: 'Smart', color: '#137946', textColor: 'white', image: smartLogo },
        { id: 'tnt', name: 'TNT', color: '#F18E00', textColor: 'black', image: tntLogo },
        { id: 'dito', name: 'DITO', color: '#F2052C', textColor: 'white', image: ditoLogo },
    ];

    const handleSelect = (networkId) => {
        soundManager.click();
        setNetwork(networkId);
        navigate('/enter-number');
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center"
                style={{ width: '100%', maxWidth: '800px' }}
            >
                <h2 style={{ fontSize: '2.5rem', marginBottom: '2rem' }}>
                    Pili og Network
                </h2>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '1.5rem',
                    padding: '0 1rem'
                }}>
                    {networks.map((net) => (
                        <motion.button
                            key={net.id}
                            className="touch-target"
                            onClick={() => handleSelect(net.id)}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            style={{
                                background: net.color,
                                color: net.textColor,
                                border: 'none',
                                borderRadius: '15px',
                                padding: '1.5rem',
                                fontSize: '2rem',
                                fontWeight: 'bold',
                                boxShadow: '0 5px 15px rgba(0,0,0,0.2)',
                                cursor: 'pointer',
                                height: '120px'
                            }}
                        >
                            <img
                                src={net.image}
                                alt={net.name}
                                style={{
                                    height: '60px',
                                    marginBottom: '0.5rem',
                                    objectFit: 'contain',
                                    filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))'
                                }}
                            />
                            <div>{net.name}</div>
                        </motion.button>
                    ))}
                </div>

                <div style={{ marginTop: '3rem', display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                    <motion.button
                        className="btn touch-target"
                        style={{ background: 'rgba(255,255,255,0.1)' }}
                        onClick={() => navigate('/')}
                        whileTap={{ scale: 0.95 }}
                    >
                        ← Balik
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
}

export default NetworkSelectScreen;
