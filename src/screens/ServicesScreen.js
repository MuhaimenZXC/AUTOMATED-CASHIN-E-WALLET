import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import { useInactivityTimer } from '../hooks/useInactivityTimer';
import soundManager from '../utils/soundManager';
import gLogo from '../assets/g_logo.png';
import mayaLogo from '../assets/maya_logo.png';
import loadLogo from '../assets/load.png';
// import jakerLogo from '../assets/jaker_logo.png'; // Unused

function ServicesScreen() {
    const navigate = useNavigate();
    const [availableServices, setAvailableServices] = React.useState({ gcash: true, maya: true, buy_load: true });
    const [maintenance, setMaintenance] = React.useState(false);

    useEffect(() => {
        const init = async () => {
            reset();
            const result = await startSession();
            if (result && result.services) {
                setAvailableServices(result.services);
            }
            if (result && result.error_code === 'MAINTENANCE_MODE') {
                setMaintenance(true);
            }
        };
        init();
    }, [reset, startSession]);

    // Auto-reset after 60 seconds of inactivity
    useInactivityTimer(60000);

    const services = [
        {
            id: 'gcash',
            name: 'GCash',
            icon: '💙',
            color: 'linear-gradient(135deg, #007DFE 0%, #0056b3 100%)',
            image: gLogo,
            enabled: availableServices.gcash
        },
        {
            id: 'maya',
            name: 'Maya',
            icon: '💚',
            color: 'linear-gradient(135deg, #00C853 0%, #009624 100%)',
            image: mayaLogo,
            enabled: availableServices.maya
        },
        {
            id: 'eload',
            name: 'Buy Load',
            icon: '📱',
            color: 'linear-gradient(135deg, #FF6B00 0%, #E65100 100%)',
            image: loadLogo,
            enabled: availableServices.buy_load
        }
    ];

    const handleSelect = (service) => {
        if (!service.enabled) {
            soundManager.error();
            return;
        }
        soundManager.click();
        setService(service.id);
        if (service.id === 'eload') {
            navigate('/network-select');
        } else {
            navigate('/enter-number');
        }
    };

    if (maintenance) {
        return (
            <div className="screen">
                <div className="glass-card text-center">
                    <h1 style={{ color: 'var(--danger)' }}>UNDER MAINTENANCE</h1>
                    <p>Mobalik ra mi sa dili madugay. Salamat sa pagsabot.</p>
                    <button className="btn btn-primary" onClick={() => window.location.reload()}>Retry</button>
                </div>
            </div>
        );
    }

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center"
                style={{ width: '100%', maxWidth: 'none', padding: '0 2rem' }}
            >
                {/* Branding Section (Moved from WelcomeScreen) */}
                <div className="logo-container" style={{ marginBottom: '2rem', transform: 'scale(0.8)' }}>
                    <img
                        src={gLogo}
                        alt="GCash"
                        className="brand-logo gcash-logo"
                        style={{ height: '120px', width: '120px' }}
                    />
                    <img
                        src={mayaLogo}
                        alt="Maya"
                        className="brand-logo"
                        style={{ height: '120px', width: '120px', borderRadius: '50%' }}
                    />
                </div>

                <h1 style={{
                    fontSize: '3.5rem',
                    marginBottom: '1rem',
                    textShadow: '0 4px 8px rgba(0,0,0,0.3)',
                    textTransform: 'uppercase',
                    letterSpacing: '2px'
                }}>
                    Automatic Cash-In
                </h1>

                <h2 style={{
                    fontSize: '1.8rem',
                    marginBottom: '3rem',
                    color: 'var(--warning)',
                    textTransform: 'uppercase',
                    opacity: 0.9
                }}>
                    Pili og Serbisyo
                </h2>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
                    gap: '2.5rem',
                    padding: '0 2rem',
                    maxWidth: '1400px',
                    margin: '0 auto'
                }}>
                    {services.map((service) => (
                        <motion.button
                            key={service.id}
                            className="touch-target"
                            onClick={() => handleSelect(service.id)}
                            whileHover={{ scale: 1.05, translateY: -10 }}
                            whileTap={{ scale: 0.95 }}
                            style={{
                                background: service.color,
                                border: 'none',
                                borderRadius: '30px',
                                padding: '3rem 2rem',
                                color: 'white',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 15px 35px rgba(0,0,0,0.3)',
                                cursor: service.enabled ? 'pointer' : 'not-allowed',
                                height: '350px', // Taller buttons
                                position: 'relative',
                                overflow: 'hidden',
                                opacity: service.enabled ? 1 : 0.6,
                                filter: service.enabled ? 'none' : 'grayscale(0.5)'
                            }}
                        >
                            {/* Glossy Effect Overlay */}
                            <div style={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                height: '40%',
                                background: 'linear-gradient(to bottom, rgba(255,255,255,0.25), transparent)',
                                pointerEvents: 'none'
                            }} />

                            <div style={{
                                fontSize: '6rem',
                                marginBottom: '1.5rem',
                                filter: 'drop-shadow(0 4px 6px rgba(0,0,0,0.2))'
                            }}>
                                {service.image ? (
                                    <img src={service.image} alt={service.name} style={{ height: '100px', objectFit: 'contain' }} />
                                ) : (
                                    service.icon
                                )}
                            </div>
                            <span style={{
                                fontSize: '2.5rem',
                                fontWeight: 'bold',
                                textShadow: '0 2px 4px rgba(0,0,0,0.2)',
                                letterSpacing: '1px'
                            }}>
                                {service.name} {!service.enabled && <span style={{ fontSize: '1rem', display: 'block', color: 'var(--gray)' }}>(Maintenance)</span>}
                            </span>
                        </motion.button>
                    ))}
                </div>

                {/* Hidden Admin Access (for development/testing) */}
                <div style={{ marginTop: '4rem', opacity: 0.3 }}>
                    <button
                        onClick={() => navigate('/admin/login')}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'white',
                            fontSize: '0.8rem',
                            cursor: 'pointer'
                        }}
                    >
                        ⚙️ Admin
                    </button>
                </div>
            </motion.div>
        </div>
    );
}

export default ServicesScreen;
