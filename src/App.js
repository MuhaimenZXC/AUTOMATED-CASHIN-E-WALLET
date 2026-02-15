import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { KioskProvider } from './context/KioskContext';
import { NetworkStatusProvider, NetworkStatusIndicator } from './context/NetworkStatusContext';
// import WelcomeScreen from './screens/WelcomeScreen';
import ServicesScreen from './screens/ServicesScreen';
import NetworkSelectScreen from './screens/NetworkSelectScreen';
import NumberInputScreen from './screens/NumberInputScreen';
import ConfirmationScreen from './screens/ConfirmationScreen';
import IdentifyScreen from './screens/IdentifyScreen';
import WalletSelectScreen from './screens/WalletSelectScreen';
import CashInsertScreen from './screens/CashInsertScreen';
import AmountInputScreen from './screens/AmountInputScreen';
import ProcessingScreen from './screens/ProcessingScreen';
import SuccessScreen from './screens/SuccessScreen';
import ErrorScreen from './screens/ErrorScreen';
import OutOfServiceScreen from './screens/OutOfServiceScreen';
import ReceiptPage from './screens/ReceiptPage';
import AdminLoginScreen from './screens/AdminLoginScreen';
import AdminDashboardScreen from './screens/AdminDashboardScreen';
import AdminSettingsScreen from './screens/AdminSettingsScreen';
import './App.css';

function App() {
    return (
        <NetworkStatusProvider>
            <KioskProvider>
                <Router>
                    <div className="app">
                        <Routes>
                            <Route path="/" element={<ServicesScreen />} />
                            <Route path="/network-select" element={<NetworkSelectScreen />} />
                            <Route path="/enter-number" element={<NumberInputScreen />} />
                            <Route path="/enter-amount" element={<AmountInputScreen />} />
                            <Route path="/confirmation" element={<ConfirmationScreen />} />

                            {/* Legacy/Admin Routes */}
                            <Route path="/identify" element={<IdentifyScreen />} />
                            <Route path="/wallet" element={<WalletSelectScreen />} />

                            {/* <Route path="/amount-preview" element={<AmountPreviewScreen />} /> */}
                            <Route path="/cash-insert" element={<CashInsertScreen />} />
                            <Route path="/cash" element={<CashInsertScreen />} />
                            <Route path="/processing" element={<ProcessingScreen />} />
                            <Route path="/success" element={<SuccessScreen />} />
                            <Route path="/error" element={<ErrorScreen />} />
                            <Route path="/out-of-service" element={<OutOfServiceScreen />} />
                            <Route path="/receipt/:reference" element={<ReceiptPage />} />

                            {/* Admin Routes */}
                            <Route path="/admin/login" element={<AdminLoginScreen />} />
                            <Route path="/admin/dashboard" element={<AdminDashboardScreen />} />
                            <Route path="/admin/settings" element={<AdminSettingsScreen />} />
                        </Routes>
                        <NetworkStatusIndicator />
                    </div>
                </Router>
            </KioskProvider>
        </NetworkStatusProvider>
    );
}

export default App;
