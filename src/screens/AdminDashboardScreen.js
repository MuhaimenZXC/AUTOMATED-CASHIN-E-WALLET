import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import soundManager from '../utils/soundManager';

function AdminDashboardScreen() {
    const navigate = useNavigate();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showTopUp, setShowTopUp] = useState(false);
    const [topUpData, setTopUpData] = useState({ type: 'ecpay', amount: '', notes: '' });
    const [topUpStatus, setTopUpStatus] = useState({ loading: false, message: '' });

    useEffect(() => {
        const fetchDashboard = async () => {
            const token = localStorage.getItem('admin_token');
            if (!token) {
                navigate('/admin/login');
                return;
            }

            try {
                const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/admin/dashboard`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await response.json();
                if (data.success) {
                    setStats(data);
                } else {
                    setError('Failed to load stats');
                    if (response.status === 401) navigate('/admin/login');
                }
            } catch (err) {
                setError('Connection error');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboard();
        const interval = setInterval(fetchDashboard, 30000); // 30s auto-refresh
        return () => clearInterval(interval);
    }, [navigate]);

    const handleLogout = () => {
        localStorage.removeItem('admin_token');
        navigate('/admin/login');
    };

    const handleTopUp = async (e) => {
        e.preventDefault();
        setTopUpStatus({ loading: true, message: '' });
        const token = localStorage.getItem('admin_token');

        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/admin/balance/topup`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(topUpData),
            });
            const data = await response.json();
            if (data.success) {
                soundManager.success();
                setTopUpStatus({ loading: false, message: '✅ ' + data.message });
                setTimeout(() => setShowTopUp(false), 2000);
            } else {
                setTopUpStatus({ loading: false, message: '❌ ' + (data.message || 'Failed') });
            }
        } catch (err) {
            setTopUpStatus({ loading: false, message: '❌ Connection error' });
        }
    };

    if (loading) return <div className="screen"><div className="spinner"></div></div>;

    return (
        <div className="screen" style={{ background: '#f0f2f5', color: '#1a1a2e', padding: '2rem', overflowY: 'auto' }}>
            <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
                {/* Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <div>
                        <h1 style={{ fontSize: '2rem', margin: 0 }}>📊 Performance Dashboard</h1>
                        <p style={{ color: '#666' }}>Kiosk Health and Transaction Overview</p>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn btn-secondary" onClick={() => navigate('/')}>Kiosk Mode</button>
                        <button className="btn btn-danger" onClick={handleLogout}>Logout</button>
                    </div>
                </div>

                {/* Primary Stats */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
                    <StatCard title="Today's Revenue" value={`₱${stats.today.amount.toLocaleString()}`} icon="💰" color="#00bf72" />
                    <StatCard title="Success Rate" value={`${stats.today.transactions > 0 ? ((stats.today.successful / stats.today.transactions) * 100).toFixed(1) : 0}%`} icon="📈" color="#00aeef" />
                    <StatCard title="Active Kiosks" value={stats.active_kiosks} icon="🤖" color="#7b2cb1" />
                    <StatCard title="ECPay Balance" value={`₱${stats.ecpay_balance.toLocaleString()}`} icon="🏦" color="#ff9f43" />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '2rem' }}>
                    {/* Left Column */}
                    <div>
                        {/* Summary Tables */}
                        <div className="glass-card" style={{ background: 'white', color: '#333', padding: '1.5rem', marginBottom: '2rem' }}>
                            <h3 style={{ marginBottom: '1rem' }}>Transaction Summary</h3>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: '#f8f9fa', fontSize: '0.85rem' }}>
                                        <th style={{ padding: '0.75rem', textAlign: 'left' }}>Period</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Volume</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Gross Amount</th>
                                        <th style={{ padding: '0.75rem', textAlign: 'right' }}>Total Fees</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '0.75rem' }}>Today</td>
                                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>{stats.today.transactions}</td>
                                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>₱{stats.today.amount.toLocaleString()}</td>
                                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>₱{stats.today.fees.toLocaleString()}</td>
                                    </tr>
                                    <tr style={{ fontWeight: 'bold' }}>
                                        <td style={{ padding: '0.75rem' }}>Monthly</td>
                                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>{stats.monthly.transactions}</td>
                                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>₱{stats.monthly.amount.toLocaleString()}</td>
                                        <td style={{ padding: '0.75rem', textAlign: 'right' }}>₱{stats.monthly.fees.toLocaleString()}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Recent Alerts */}
                        <div className="glass-card" style={{ background: 'white', color: '#333', padding: '1.5rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <h3 style={{ margin: 0 }}>⚠️ Critical Alerts</h3>
                                <span style={{ background: '#ffeaa7', padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.75rem' }}>Last 24 Hours</span>
                            </div>
                            {stats.recent_errors.length === 0 ? (
                                <p style={{ color: '#2ecc71', textAlign: 'center', padding: '2rem' }}>✓ System healthy. No recent alerts.</p>
                            ) : (
                                stats.recent_errors.map(err => (
                                    <div key={err.id} style={{ display: 'flex', gap: '1rem', padding: '0.75rem', borderBottom: '1px solid #eee', alignItems: 'center' }}>
                                        <div style={{ background: err.severity === 'critical' ? '#ff7675' : '#fab1a0', color: 'white', padding: '0.3rem 0.5rem', borderRadius: '4px', fontSize: '0.65rem', textTransform: 'uppercase' }}>
                                            {err.severity}
                                        </div>
                                        <div style={{ flex: 1 }}>
                                            <p style={{ margin: 0, fontWeight: '500' }}>{err.error_type}</p>
                                            <p style={{ margin: 0, fontSize: '0.75rem', color: '#666' }}>{err.message}</p>
                                        </div>
                                        <div style={{ fontSize: '0.75rem', color: '#999' }}>
                                            {new Date(err.created_at).toLocaleTimeString()}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Right Column */}
                    <div>
                        {/* Wallet Distribution */}
                        <div className="glass-card" style={{ background: 'white', color: '#333', padding: '1.5rem', marginBottom: '2rem' }}>
                            <h3 style={{ marginBottom: '1rem' }}>Wallet Usage</h3>
                            {stats.by_wallet_type.map(w => (
                                <div key={w.wallet_type} style={{ marginBottom: '1rem' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                                        <span>{w.wallet_type.toUpperCase()}</span>
                                        <span style={{ fontWeight: 'bold' }}>₱{w.amount.toLocaleString()}</span>
                                    </div>
                                    <div style={{ height: '8px', background: '#eee', borderRadius: '4px', overflow: 'hidden' }}>
                                        <div style={{
                                            width: `${(w.amount / stats.today.amount) * 100}%`,
                                            height: '100%',
                                            background: '#00aeef'
                                        }} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Quick Actions */}
                        <div className="glass-card" style={{ background: 'white', color: '#333', padding: '1.5rem' }}>
                            <h3 style={{ marginBottom: '1rem' }}>Quick Actions</h3>
                            <button className="btn btn-primary" style={{ width: '100%', marginBottom: '1rem' }} onClick={() => setShowTopUp(true)}>
                                ➕ Top Up / Refill
                            </button>
                            <button className="btn btn-secondary" style={{ width: '100%', marginBottom: '1rem' }} onClick={() => soundManager.click()}>
                                💾 Export Reports
                            </button>
                            <button className="btn btn-secondary" style={{ width: '100%' }} onClick={() => navigate('/admin/settings')}>
                                ⚙️ System Settings
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Top Up Modal */}
            {showTopUp && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }}>
                    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-card" style={{ background: 'white', color: '#333', maxWidth: '400px', width: '90%' }}>
                        <h2>Balance Top-Up</h2>
                        <form onSubmit={handleTopUp} style={{ marginTop: '1.5rem' }}>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Account Type</label>
                                <select
                                    className="input-field"
                                    style={{ color: '#333' }}
                                    value={topUpData.type}
                                    onChange={(e) => setTopUpData({ ...topUpData, type: e.target.value })}
                                >
                                    <option value="ecpay">ECPay E-Wallet (Simulation)</option>
                                    <option value="machine">Machine Cash (Physical)</option>
                                </select>
                            </div>
                            <div style={{ marginBottom: '1rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Amount (PHP)</label>
                                <input
                                    type="number"
                                    className="input-field"
                                    style={{ color: '#333' }}
                                    value={topUpData.amount}
                                    onChange={(e) => setTopUpData({ ...topUpData, amount: e.target.value })}
                                    placeholder="Enter amount"
                                    required
                                />
                            </div>
                            <div style={{ marginBottom: '1.5rem' }}>
                                <label style={{ display: 'block', marginBottom: '0.5rem' }}>Notes</label>
                                <input
                                    type="text"
                                    className="input-field"
                                    style={{ color: '#333' }}
                                    value={topUpData.notes}
                                    onChange={(e) => setTopUpData({ ...topUpData, notes: e.target.value })}
                                    placeholder="Refill reference, etc."
                                />
                            </div>

                            {topUpStatus.message && (
                                <p style={{ marginBottom: '1rem', color: topUpStatus.message.includes('✅') ? '#27ae60' : '#e74c3c' }}>
                                    {topUpStatus.message}
                                </p>
                            )}

                            <div style={{ display: 'flex', gap: '1rem' }}>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowTopUp(false)} style={{ flex: 1 }}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={topUpStatus.loading} style={{ flex: 1 }}>
                                    {topUpStatus.loading ? 'Processing...' : 'Confirm'}
                                </button>
                            </div>
                        </form>
                    </motion.div>
                </div>
            )}
        </div>
    );
}

function StatCard({ title, value, icon, color }) {
    return (
        <div className="glass-card" style={{ background: 'white', color: '#333', padding: '1.5rem', borderLeft: `6px solid ${color}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <p style={{ color: '#666', fontSize: '0.875rem', margin: '0 0 0.5rem 0' }}>{title}</p>
                    <h2 style={{ margin: 0, fontSize: '1.75rem' }}>{value}</h2>
                </div>
                <div style={{ fontSize: '2.5rem', opacity: 0.8 }}>{icon}</div>
            </div>
        </div>
    );
}

export default AdminDashboardScreen;
