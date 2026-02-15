<?php

namespace App\Services;

use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use App\Models\Setting;
use App\Mail\KioskAlertMail;

class EmailAlertService
{
    protected bool $enabled;
    protected array $recipients;

    public function __construct()
    {
        $this->loadConfig();
    }

    protected function loadConfig(): void
    {
        $settings = Setting::whereIn('key', [
            'email_alerts_enabled',
            'email_alert_recipients'
        ])->pluck('value', 'key');

        $this->enabled = ($settings['email_alerts_enabled'] ?? 'false') === 'true';
        
        $recipientString = $settings['email_alert_recipients'] ?? '';
        $this->recipients = array_filter(array_map('trim', explode(',', $recipientString)));
    }

    /**
     * Send alert email
     */
    public function sendAlert(string $alertType, array $data = []): array
    {
        if (!$this->enabled) {
            Log::info('Email alerts disabled, skipping');
            return ['success' => false, 'message' => 'Email alerts disabled'];
        }

        if (empty($this->recipients)) {
            Log::warning('No email recipients configured');
            return ['success' => false, 'message' => 'No recipients configured'];
        }

        try {
            $subject = $this->getSubject($alertType, $data);
            $content = $this->getContent($alertType, $data);

            Mail::to($this->recipients)->send(new KioskAlertMail($subject, $content, $alertType, $data));

            Log::info("Alert email sent: {$alertType}");
            return ['success' => true, 'recipients' => count($this->recipients)];

        } catch (\Exception $e) {
            Log::error('Email alert failed: ' . $e->getMessage());
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }

    /**
     * Get email subject
     */
    protected function getSubject(string $alertType, array $data): string
    {
        $kioskId = $data['kiosk_id'] ?? 'KIOSK';
        
        $subjects = [
            'kiosk_offline' => "⚠️ ALERT: Kiosk {$kioskId} is Offline",
            'cash_drawer_full' => "💰 ALERT: Cash Drawer Full on {$kioskId}",
            'transaction_failed' => "❌ Transaction Failed on {$kioskId}",
            'hardware_error' => "🔧 Hardware Error on {$kioskId}",
            'fraud_detected' => "🚨 SECURITY: Fraud Detected on {$kioskId}",
            'daily_report' => "📊 Daily Report - {$kioskId}",
        ];

        return $subjects[$alertType] ?? "Kiosk Alert: {$alertType}";
    }

    /**
     * Get email content
     */
    protected function getContent(string $alertType, array $data): array
    {
        $kioskId = $data['kiosk_id'] ?? 'UNKNOWN';
        $timestamp = now()->format('F d, Y h:i A');

        switch ($alertType) {
            case 'kiosk_offline':
                return [
                    'title' => 'Kiosk Offline Alert',
                    'message' => "Kiosk {$kioskId} has gone offline and is not responding to heartbeat checks.",
                    'details' => [
                        'Kiosk ID' => $kioskId,
                        'Last Heartbeat' => $data['last_heartbeat'] ?? 'Unknown',
                        'Detected At' => $timestamp,
                    ],
                    'action' => 'Please check the kiosk immediately to ensure it is operational.',
                    'severity' => 'high',
                ];

            case 'cash_drawer_full':
                return [
                    'title' => 'Cash Drawer Full Alert',
                    'message' => "The cash drawer on {$kioskId} has reached capacity and needs to be collected.",
                    'details' => [
                        'Kiosk ID' => $kioskId,
                        'Cash Level' => ($data['cash_level'] ?? 0) . '%',
                        'Estimated Amount' => '₱' . number_format($data['cash_amount'] ?? 0, 2),
                        'Alert Time' => $timestamp,
                    ],
                    'action' => 'Schedule cash collection as soon as possible to avoid service interruption.',
                    'severity' => 'medium',
                ];

            case 'fraud_detected':
                return [
                    'title' => 'Fraud Detection Alert',
                    'message' => "Suspicious activity has been detected on {$kioskId}.",
                    'details' => [
                        'Kiosk ID' => $kioskId,
                        'Fraud Type' => $data['fraud_type'] ?? 'Unknown',
                        'Account Number' => $data['account_number'] ?? 'N/A',
                        'Detection Time' => $timestamp,
                    ],
                    'action' => 'Review the flagged transactions in the admin dashboard immediately.',
                    'severity' => 'critical',
                ];

            default:
                return [
                    'title' => 'Kiosk Alert',
                    'message' => $data['message'] ?? "An alert was triggered on {$kioskId}.",
                    'details' => array_merge(['Kiosk ID' => $kioskId, 'Time' => $timestamp], $data),
                    'action' => 'Please review the admin dashboard for more details.',
                    'severity' => 'low',
                ];
        }
    }
}
