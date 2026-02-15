import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import soundManager from '../utils/soundManager';

export default function AdminSettingsScreen() {
    const navigate = useNavigate();
    const [settings, setSettings] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [activeTab, setActiveTab] = useState('general');

    useEffect(() => {
        const fetchSettings = async () => {
            const token = localStorage.getItem('admin_token');
            if (!token) {
                navigate('/admin/login');
                return;
            }

            try {
                const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/admin/settings/all`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await response.json();
                if (data.success) {
                    setSettings(data.settings);
                } else {
                    setError('Failed to load settings');
                }
            } catch (err) {
                setError('Connection error');
            } finally {
                setLoading(false);
            }
        };

        fetchSettings();
    }, [navigate]);

    const handleUpdate = async (key, value) => {
        setSaving(true);
        setError('');
        setSuccess('');
        const token = localStorage.getItem('admin_token');

        try {
            const response = await fetch(`${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/admin/settings/update`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ key, value }),
            });
            const data = await response.json();
            if (data.success) {
                setSuccess('Settings updated successfully!');
                soundManager.success();
            } else {
                setError(data.message || 'Update failed');
            }
        } catch (err) {
            setError('Connection error');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="screen"><div className="spinner"></div></div>;

    const sections = {
        general: {
            title: 'General',
            fields: [
                { key: 'kiosk_name', label: 'Kiosk Name', type: 'text', section: 'general' },
                { key: 'kiosk_id', label: 'Kiosk ID', type: 'text', section: 'general' },
                { key: 'charge_fee', label: 'Service Fee (PHP)', type: 'number', section: 'general' },
                { key: 'min_amount', label: 'Min Cash-In', type: 'number', section: 'general' },
                { key: 'max_amount', label: 'Max Cash-In', type: 'number', section: 'general' },
            ]
        },
        control: {
            title: 'System Control',
            fields: [
                { key: 'maintenance_mode', label: 'Maintenance Mode (Global)', type: 'boolean', section: 'general' },
                { key: 'service_gcash_enabled', label: 'Enable GCash Service', type: 'boolean', section: 'services' },
                { key: 'service_maya_enabled', label: 'Enable Maya Service', type: 'boolean', section: 'services' },
                { key: 'service_eload_enabled', label: 'Enable Buy Load Service', type: 'boolean', section: 'services' },
            ]
        },
        api: {
            title: 'API & Security',
            fields: [
                { key: 'ecpay_base_url', label: 'ECPay Base URL', type: 'text', section: 'api_config' },
                { key: 'ecpay_merchant_id', label: 'Merchant ID', type: 'text', section: 'api_config' },
                { key: 'ecpay_secret_key', label: 'Secret Key', type: 'password', section: 'api_config' },
                { key: 'ecpay_simulation_mode', label: 'Simulation Mode', type: 'boolean', section: 'api_config' },
                { key: 'agent_pin', label: 'Agent PIN', type: 'text', section: 'api_config' },
                { key: 'api_rate_limit', label: 'Rate Limit (req/min)', type: 'number', section: 'security' },
            ]
        },
        fraud: {
            title: 'Fraud Protection',
            fields: [
                { key: 'fraud_rapid_transaction_threshold', label: 'Rapid TRX Threshold', type: 'number', section: 'fraud_detection' },
                { key: 'fraud_repeated_number_threshold', label: 'Repeated Number Threshold', type: 'number', section: 'fraud_detection' },
                { key: 'fraud_unusual_amount_threshold', label: 'Unusual Amount (PHP)', type: 'number', section: 'fraud_detection' },
            ]
        },
        alerts: {
            title: 'Alerts',
            fields: [
                { key: 'sms_alerts_enabled', label: 'Enable SMS Alerts', type: 'boolean', section: 'sms_alerts' },
                { key: 'philsms_api_key', label: 'PhilSMS API Key', type: 'password', section: 'sms_alerts' },
                { key: 'philsms_sender_id', label: 'PhilSMS Sender ID', type: 'text', section: 'sms_alerts' },
                { key: 'sms_alert_recipients', label: 'SMS Recipients', type: 'text', section: 'sms_alerts' },
                { key: 'email_alerts_enabled', label: 'Enable Email Alerts', type: 'boolean', section: 'email_alerts' },
                { key: 'email_alert_recipients', label: 'Email Recipients', type: 'text', section: 'email_alerts' },
            ]
        },
        receipt: {
            title: 'Receipts',
            fields: [
                { key: 'receipt_header_text', label: 'Receipt Header', type: 'text', section: 'receipt' },
                { key: 'receipt_footer_text', label: 'Receipt Footer', type: 'text', section: 'receipt' },
                { key: 'receipt_support_phone', label: 'Support Phone', type: 'text', section: 'receipt' },
            ]
        },
        maintenance: {
            title: 'Operating Hours',
            fields: [
                { key: 'open_time', label: 'Open Time', type: 'text', section: 'operating_hours' },
                { key: 'close_time', label: 'Close Time', type: 'text', section: 'operating_hours' },
            ]
        }
    };

    return (
        <div className="screen admin-screen" style={{ justifyContent: 'flex-start', paddingTop: '5rem' }}>
            <div className="glass-card" style={{ maxWidth: '1000px', width: '95%', textAlign: 'left', padding: '2rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <h1 style={{ margin: 0 }}>System Settings</h1>
                    <button className="btn btn-secondary" onClick={() => navigate('/admin/dashboard')}>Back to Dashboard</button>
                </div>

                {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
                {success && <div style={{ color: 'var(--success)', marginBottom: '1rem' }}>{success}</div>}

                <div style={{ display: 'flex', gap: '2rem' }}>
                    {/* Sidebar Tabs */}
                    <div style={{ width: '200px', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {Object.keys(sections).map(tab => (
                            <button
                                key={tab}
                                className={`btn ${activeTab === tab ? 'btn-primary' : ''}`}
                                style={{ width: '100%', justifyContent: 'flex-start', background: activeTab === tab ? '' : 'rgba(255,255,255,0.05)' }}
                                onClick={() => setActiveTab(tab)}
                            >
                                {sections[tab].title}
                            </button>
                        ))}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1, background: 'rgba(255,255,255,0.05)', borderRadius: '16px', padding: '1.5rem' }}>
                        <h2 style={{ marginBottom: '1.5rem' }}>{sections[activeTab].title} Settings</h2>

                        {sections[activeTab].fields.map(field => {
                            const currentValue = settings[field.section][field.key];
                            return (
                                <div key={field.key} style={{ marginBottom: '1.5rem' }}>
                                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>{field.label}</label>

                                    <div style={{ display: 'flex', gap: '1rem' }}>
                                        {field.type === 'boolean' ? (
                                            <select
                                                className="input-field"
                                                style={{ flex: 1, padding: '0.8rem', fontSize: '1rem', color: '#333', background: 'white' }}
                                                value={currentValue ? 'true' : 'false'}
                                                onChange={(e) => handleUpdate(field.key, e.target.value)}
                                            >
                                                <option value="true">Enabled</option>
                                                <option value="false">Disabled</option>
                                            </select>
                                        ) : (
                                            <input
                                                type={field.type}
                                                className="input-field"
                                                style={{ flex: 1, padding: '0.8rem', fontSize: '1rem', color: '#333', background: 'white', textAlign: 'left' }}
                                                defaultValue={field.type === 'password' ? '' : currentValue}
                                                placeholder={field.type === 'password' ? '••••••••' : ''}
                                                onBlur={(e) => {
                                                    if (e.target.value !== '' && e.target.value !== currentValue) {
                                                        handleUpdate(field.key, e.target.value);
                                                    }
                                                }}
                                            />
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
            {saving && (
                <div style={{ position: 'fixed', bottom: '2rem', right: '2rem', padding: '1rem 2rem', background: 'var(--primary)', color: 'white', borderRadius: '50px', boxShadow: 'var(--shadow)' }}>
                    Saving changes...
                </div>
            )}
        </div>
    );
}
