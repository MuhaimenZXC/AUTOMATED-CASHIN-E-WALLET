import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';

function ReceiptPage() {
    const { reference } = useParams();
    const [receipt, setReceipt] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchReceipt = async () => {
            try {
                const response = await fetch(
                    `${process.env.REACT_APP_API_URL || 'http://localhost:8000'}/api/receipt/${reference}`
                );
                const data = await response.json();
                if (data.success) {
                    setReceipt(data.receipt);
                } else {
                    setError(data.message || 'Receipt not found');
                }
            } catch (err) {
                setError('Failed to load receipt');
            }
            setLoading(false);
        };

        fetchReceipt();
    }, [reference]);

    const walletNames = {
        gcash: 'GCash',
        maya: 'Maya',
        globe_load: 'Globe Load',
        smart_load: 'Smart Load',
        tm_load: 'TM Load',
        tnt_load: 'TNT Load',
        dito_load: 'DITO Load'
    };

    if (loading) {
        return (
            <div className="screen" style={{ background: 'linear-gradient(135deg, #1a1a2e, #16162a)' }}>
                <div className="text-center">
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📄</div>
                    <p>Loading receipt...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="screen" style={{ background: 'linear-gradient(135deg, #1a1a2e, #16162a)' }}>
                <div className="text-center">
                    <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>❌</div>
                    <h2>Receipt Not Found</h2>
                    <p className="text-gray">{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="screen" style={{
            background: 'linear-gradient(135deg, #1a1a2e, #16162a)',
            minHeight: '100vh',
            padding: '2rem'
        }}>
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ maxWidth: '500px', margin: '0 auto' }}
            >
                {/* Header */}
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>✅</div>
                    <h1 style={{ color: 'var(--success)', marginBottom: '0.5rem' }}>
                        Transaction Successful
                    </h1>
                    <p style={{ color: 'var(--gray)' }}>Digital Receipt</p>
                </div>

                {/* Receipt Card */}
                <div style={{
                    background: 'white',
                    borderRadius: '20px',
                    padding: '2rem',
                    color: '#333',
                    boxShadow: '0 10px 40px rgba(0,0,0,0.3)'
                }}>
                    {/* Logo/Title */}
                    <div style={{ textAlign: 'center', marginBottom: '1.5rem', borderBottom: '2px dashed #eee', paddingBottom: '1rem' }}>
                        <h2 style={{ color: '#00d8ff', margin: 0 }}>{receipt.meta?.header || '💰 Kiosk Cash-In'}</h2>
                        <p style={{ fontSize: '0.75rem', color: '#999', marginTop: '0.25rem' }}>
                            Official Digital Receipt
                        </p>
                    </div>

                    {/* Reference */}
                    <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <p style={{ fontSize: '0.75rem', color: '#999', marginBottom: '0.25rem' }}>Reference Number</p>
                        <p style={{ fontSize: '1.25rem', fontWeight: 'bold', fontFamily: 'monospace' }}>
                            {receipt.transaction_ref}
                        </p>
                    </div>

                    {/* Details Grid */}
                    <div style={{ marginBottom: '1.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #eee' }}>
                            <span style={{ color: '#666' }}>Date & Time</span>
                            <span style={{ fontWeight: '500' }}>{new Date(receipt.created_at).toLocaleString()}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #eee' }}>
                            <span style={{ color: '#666' }}>Service</span>
                            <span style={{ fontWeight: '500' }}>{walletNames[receipt.wallet_type] || receipt.wallet_type}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #eee' }}>
                            <span style={{ color: '#666' }}>Account Number</span>
                            <span style={{ fontWeight: '500' }}>{receipt.account_number}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.75rem 0', borderBottom: '1px solid #eee' }}>
                            <span style={{ color: '#666' }}>ECPay Reference</span>
                            <span style={{ fontWeight: '500' }}>{receipt.ecpay_reference || 'N/A'}</span>
                        </div>
                    </div>

                    {/* Amount Summary */}
                    <div style={{ background: '#f8f9fa', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                            <span>Amount</span>
                            <span>₱{parseFloat(receipt.amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', color: '#666' }}>
                            <span>Fee</span>
                            <span>₱{parseFloat(receipt.fee || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '1.25rem', borderTop: '2px solid #ddd', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                            <span>Total Loaded</span>
                            <span style={{ color: '#00bf72' }}>₱{parseFloat(receipt.net_amount || receipt.amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                        </div>
                    </div>

                    {/* Status Badge */}
                    <div style={{ textAlign: 'center' }}>
                        <span style={{
                            background: receipt.status === 'completed' ? '#d4edda' : '#fff3cd',
                            color: receipt.status === 'completed' ? '#155724' : '#856404',
                            padding: '0.5rem 1.5rem',
                            borderRadius: '20px',
                            fontWeight: '600',
                            fontSize: '0.875rem'
                        }}>
                            {receipt.status === 'completed' ? '✓ COMPLETED' : receipt.status.toUpperCase()}
                        </span>
                    </div>

                    {/* Footer */}
                    <div style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.75rem', color: '#999' }}>
                        <p>{receipt.meta?.footer || 'Thank you for using our kiosk!'}</p>
                        <p>For support, contact: {receipt.meta?.support || '0917-XXX-XXXX'}</p>
                    </div>
                </div>

                {/* Save/Print Options */}
                <div style={{ textAlign: 'center', marginTop: '1.5rem' }}>
                    <button
                        onClick={() => window.print()}
                        style={{
                            background: 'rgba(255,255,255,0.1)',
                            border: '1px solid rgba(255,255,255,0.2)',
                            color: 'white',
                            padding: '0.75rem 2rem',
                            borderRadius: '30px',
                            cursor: 'pointer',
                            fontSize: '1rem'
                        }}
                    >
                        🖨️ Print / Save
                    </button>
                </div>
            </motion.div>
        </div>
    );
}

export default ReceiptPage;
