import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';
import soundManager from '../utils/soundManager';
import { QRCodeSVG } from 'qrcode.react';

function SuccessScreen() {
    const navigate = useNavigate();
    const { transaction, reset } = useKiosk();
    const [showQR, setShowQR] = useState(false);

    // Play success sound on mount
    useEffect(() => {
        soundManager.success();
    }, []);

    useEffect(() => {
        if (!transaction) return;

        // Auto-redirect after 30 seconds
        const timer = setTimeout(() => {
            handleDone();
        }, 30000);

        return () => clearTimeout(timer);
    }, [transaction]);

    const handleDone = () => {
        reset();
        navigate('/');
    };

    if (!transaction) {
        return null;
    }

    // Generate receipt URL for QR code
    const receiptUrl = `${window.location.origin}/receipt/${transaction.reference}`;

    const walletNames = {
        gcash: 'GCash',
        maya: 'Maya',
        globe_load: 'Globe Load',
        smart_load: 'Smart Load',
        tm_load: 'TM Load',
        tnt_load: 'TNT Load',
        dito_load: 'DITO Load',
        school_ewallet: 'School Wallet'
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card text-center"
                style={{ width: '100%', maxWidth: '1000px' }}
            >
                {/* Success Animation */}
                <motion.div
                    className="success-check"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', bounce: 0.5 }}
                >
                    <svg viewBox="0 0 24 24">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                    </svg>
                </motion.div>

                <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', color: 'var(--success)' }}>
                    Malampuson ang Transaksyon!
                </h1>
                <p className="text-gray" style={{ marginBottom: '2rem' }}>
                    Ang imong {walletNames[transaction.wallet_type] || transaction.wallet_type} na-loadan na!
                </p>

                {/* Digital Receipt */}
                <div className="receipt">
                    <div className="receipt-header">
                        <h3 style={{ color: '#333' }}>{transaction.meta?.header || 'CASH-IN RECEIPT'}</h3>
                        <p style={{ fontSize: '0.75rem', color: '#666' }}>
                            {new Date(transaction.completed_at).toLocaleString()}
                        </p>
                    </div>

                    <div className="receipt-row">
                        <span>Reference:</span>
                        <span style={{ fontWeight: '600' }}>{transaction.reference}</span>
                    </div>
                    <div className="receipt-row">
                        <span>ECPay Ref:</span>
                        <span>{transaction.ecpay_reference || 'N/A'}</span>
                    </div>
                    <div className="receipt-row">
                        <span>Wallet:</span>
                        <span>{walletNames[transaction.wallet_type] || transaction.wallet_type}</span>
                    </div>
                    <div className="receipt-row">
                        <span>Account:</span>
                        <span>{transaction.account_number}</span>
                    </div>

                    <div className="receipt-row" style={{ borderTop: '1px dashed #ccc', marginTop: '0.5rem', paddingTop: '0.5rem' }}>
                        <span>Amount:</span>
                        <span>₱{parseFloat(transaction.amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="receipt-row">
                        <span>Fee:</span>
                        <span>₱{parseFloat(transaction.fee).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div className="receipt-row receipt-total">
                        <span>Net Amount:</span>
                        <span>₱{parseFloat(transaction.net_amount).toLocaleString('en-PH', { minimumFractionDigits: 2 })}</span>
                    </div>

                    <div style={{ marginTop: '1rem', paddingTop: '0.5rem', borderTop: '1px dashed #eee', fontSize: '0.8rem', color: '#666' }}>
                        <p>{transaction.meta?.footer || 'Salamat sa inyong paggamit!'}</p>
                        {transaction.meta?.support && <p>Support: {transaction.meta.support}</p>}
                    </div>
                </div>

                {/* Digital Receipt QR Code Section */}
                <div style={{ marginTop: '1.5rem' }}>
                    {showQR ? (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            style={{
                                background: 'white',
                                padding: '1.5rem',
                                borderRadius: '15px',
                                display: 'inline-block'
                            }}
                        >
                            <QRCodeSVG
                                value={receiptUrl}
                                size={180}
                                level="H"
                                includeMargin={true}
                            />
                            <p style={{ color: '#333', fontSize: '0.875rem', marginTop: '0.5rem' }}>
                                I-scan para sa digital receipt
                            </p>
                        </motion.div>
                    ) : (
                        <motion.button
                            className="btn btn-secondary"
                            onClick={() => setShowQR(true)}
                            whileTap={{ scale: 0.95 }}
                            style={{ marginBottom: '1rem' }}
                        >
                            📱 Kuha og Digital Receipt (QR)
                        </motion.button>
                    )}
                </div>

                <motion.button
                    className="btn btn-primary btn-lg"
                    onClick={handleDone}
                    style={{ marginTop: '1.5rem', minWidth: '300px' }}
                    whileTap={{ scale: 0.95 }}
                >
                    Human Na ✓
                </motion.button>

                <p className="text-gray" style={{ marginTop: '1rem', fontSize: '0.75rem' }}>
                    Mobalik ang screen sa sinugdanan human sa 30 segundos
                </p>
            </motion.div>
        </div>
    );
}

export default SuccessScreen;
