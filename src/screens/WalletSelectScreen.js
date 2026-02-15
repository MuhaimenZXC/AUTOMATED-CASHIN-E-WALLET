import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useKiosk } from '../context/KioskContext';

const wallets = [
    { id: 'gcash', name: 'GCash', color: '#007DFE', icon: '💙', type: 'wallet' },
    { id: 'maya', name: 'Maya', color: '#00C853', icon: '💚', type: 'wallet' },
    { id: 'globe_load', name: 'Globe Load', color: '#053164', icon: '🔵', type: 'load' },
    { id: 'tm_load', name: 'TM Load', color: '#E93139', icon: '🔴', type: 'load' },
    { id: 'smart_load', name: 'Smart Load', color: '#137946', icon: '🟢', type: 'load' },
    { id: 'tnt_load', name: 'TNT Load', color: '#F18E00', icon: '🟠', type: 'load' },
    { id: 'dito_load', name: 'DITO Load', color: '#F2052C', icon: '🔴', type: 'load' },
];

function WalletSelectScreen() {
    const navigate = useNavigate();
    const { user, setWallet, validateAccount } = useKiosk();
    const [selectedWallet, setSelectedWallet] = useState(null);
    const [accountNumber, setAccountNumber] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [accountName, setAccountName] = useState('');

    const handleWalletSelect = (walletId) => {
        setSelectedWallet(walletId);
        setAccountNumber(user?.mobile_number || '');
        setError('');
        setAccountName('');
    };

    const handleValidate = async () => {
        if (!accountNumber) {
            setError('Please enter account number');
            return;
        }

        setLoading(true);
        const result = await validateAccount(selectedWallet, accountNumber);

        if (result.success) {
            setAccountName(result.account_name || 'Account Verified');
        } else {
            setError(result.message || 'Validation failed');
        }
        setLoading(false);
    };

    const handleContinue = () => {
        if (!selectedWallet || !accountNumber) {
            setError('Please select wallet and enter account number');
            return;
        }
        setWallet(selectedWallet, accountNumber);
        navigate('/cash');
    };

    return (
        <div className="screen">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
                style={{ maxWidth: '800px', width: '100%' }}
            >
                <h2 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>
                    💳 Asa isulod ang kwarta?
                </h2>
                <p className="text-gray" style={{ marginBottom: '2rem' }}>
                    Pili og Wallet nga imong gamiton
                </p>

                {/* Wallet Options */}
                <div className="wallet-grid">
                    {wallets.map((wallet) => (
                        <motion.div
                            key={wallet.id}
                            className={`wallet-card ${selectedWallet === wallet.id ? 'selected' : ''}`}
                            onClick={() => handleWalletSelect(wallet.id)}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.98 }}
                            style={{
                                borderColor: selectedWallet === wallet.id ? wallet.color : undefined,
                            }}
                        >
                            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
                                {wallet.icon}
                            </div>
                            <h3>{wallet.name}</h3>
                        </motion.div>
                    ))}
                </div>

                {/* Account Number Input */}
                {selectedWallet && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        style={{ marginTop: '2rem' }}
                    >
                        <div className="input-group">
                            <label>
                                Mobile Number
                            </label>
                            <input
                                type="text"
                                className="input-field"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value)}
                                placeholder="09XX XXX XXXX"
                            />
                        </div>

                        {accountName && (
                            <p className="text-success" style={{ marginBottom: '1rem' }}>
                                ✓ {accountName}
                            </p>
                        )}

                        {!accountName && (
                            <button
                                className="btn btn-primary"
                                onClick={handleValidate}
                                disabled={loading}
                                style={{ marginBottom: '1rem' }}
                            >
                                {loading ? 'Gisusi pa...' : 'I-check ang Account'}
                            </button>
                        )}
                    </motion.div>
                )}

                {error && (
                    <p className="text-danger" style={{ marginBottom: '1rem' }}>
                        {error}
                    </p>
                )}

                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
                    <motion.button
                        className="btn"
                        style={{ flex: 1, background: 'var(--glass)' }}
                        onClick={() => navigate('/identify')}
                        whileTap={{ scale: 0.95 }}
                    >
                        ← Balik
                    </motion.button>
                    <motion.button
                        className="btn btn-primary"
                        style={{ flex: 2 }}
                        onClick={handleContinue}
                        disabled={!selectedWallet || !accountNumber}
                        whileTap={{ scale: 0.95 }}
                    >
                        Padayon →
                    </motion.button>
                </div>
            </motion.div>
        </div>
    );
}

export default WalletSelectScreen;
