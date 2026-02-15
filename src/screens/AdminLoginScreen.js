import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import soundManager from '../utils/soundManager';

function AdminLoginScreen() {
    const navigate = useNavigate();
    const [credentials, setCredentials] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setCredentials(prev => ({ ...prev, [name]: value }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/admin/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(credentials),
            });

            const data = await response.json();

            if (data.success) {
                localStorage.setItem('admin_token', data.token);
                soundManager.success();
                navigate('/admin/dashboard');
            } else {
                setError(data.message || 'Invalid credentials');
                soundManager.error();
            }
        } catch (err) {
            setError('Connection error');
            soundManager.error();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="screen" style={{ background: 'linear-gradient(135deg, #0f0c29, #302b63, #24243e)' }}>
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card"
                style={{ maxWidth: '450px', width: '90%', padding: '3rem 2rem' }}
            >
                <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                    <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>🛡️</div>
                    <h2 style={{ fontSize: '2rem', color: 'white' }}>Admin Portal</h2>
                    <p style={{ color: 'rgba(255,255,255,0.6)' }}>Secure Login</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div style={{ marginBottom: '1.5rem' }}>
                        <label className="text-gray" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                            Username / Email
                        </label>
                        <input
                            type="text"
                            name="username"
                            placeholder="Enter username"
                            className="input-field"
                            value={credentials.username}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div style={{ marginBottom: '2rem' }}>
                        <label className="text-gray" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem' }}>
                            Password
                        </label>
                        <input
                            type="password"
                            name="password"
                            placeholder="Enter password"
                            className="input-field"
                            value={credentials.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    {error && (
                        <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            style={{
                                background: 'rgba(231, 76, 60, 0.2)',
                                color: '#ff7675',
                                padding: '0.75rem',
                                borderRadius: '8px',
                                marginBottom: '1.5rem',
                                fontSize: '0.875rem',
                                border: '1px solid rgba(231, 76, 60, 0.3)'
                            }}
                        >
                            {error}
                        </motion.div>
                    )}

                    <motion.button
                        type="submit"
                        className="btn btn-primary"
                        style={{ width: '100%', padding: '1rem', fontSize: '1.1rem' }}
                        disabled={loading}
                        whileTap={{ scale: 0.98 }}
                    >
                        {loading ? 'Logging in...' : 'Access Dashboard'}
                    </motion.button>
                </form>

                <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                    <button
                        onClick={() => navigate('/')}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'rgba(255,255,255,0.4)',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                            textDecoration: 'underline'
                        }}
                    >
                        Return to Kiosk Mode
                    </button>
                </div>
            </motion.div>
        </div>
    );
}

export default AdminLoginScreen;
