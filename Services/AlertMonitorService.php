<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use App\Services\AnalyticsService;

class AlertMonitorService
{
    protected PhilSMSService $smsService;
    protected EmailAlertService $emailService;
    protected ECPayService $ecpayService;
    protected AnalyticsService $analyticsService; // Added this line

    public function __construct(
        PhilSMSService $smsService,
        EmailAlertService $emailService,
        ECPayService $ecpayService,
        AnalyticsService $analyticsService // Added this line
    ) {
        $this->smsService = $smsService;
        $this->emailService = $emailService;
        $this->ecpayService = $ecpayService;
        $this->analyticsService = $analyticsService; // Added this line
    }

    /**
     * Check for offline kiosks and send alerts
     */
    public function checkOfflineKiosks(): array
    {
        $offlineThresholdMinutes = 5;
        
        $offlineKiosks = DB::table('kiosk_status')
            ->where('status', '!=', 'disabled')
            ->where(function($query) use ($offlineThresholdMinutes) {
                $query->whereNull('last_heartbeat')
                    ->orWhere('last_heartbeat', '<', now()->subMinutes($offlineThresholdMinutes));
            })
            ->get();

        $alerts = [];
        foreach ($offlineKiosks as $kiosk) {
            // Check if we already sent an alert recently (within 30 mins)
            $recentAlert = DB::table('error_logs')
                ->where('kiosk_id', $kiosk->kiosk_id)
                ->where('error_type', 'kiosk_offline')
                ->where('created_at', '>', now()->subMinutes(30))
                ->exists();

            if (!$recentAlert) {
                $alertData = [
                    'kiosk_id' => $kiosk->kiosk_id,
                    'last_heartbeat' => $kiosk->last_heartbeat,
                ];

                $this->smsService->sendAlert('kiosk_offline', $alertData);
                $this->emailService->sendAlert('kiosk_offline', $alertData);

                // Log the alert
                DB::table('error_logs')->insert([
                    'kiosk_id' => $kiosk->kiosk_id,
                    'error_type' => 'kiosk_offline',
                    'severity' => 'high',
                    'message' => 'Kiosk went offline',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $alerts[] = $kiosk->kiosk_id;
            }
        }

        return ['alerted_kiosks' => $alerts, 'count' => count($alerts)];
    }

    /**
     * Check for nearly full cash drawers and send alerts
     */
    public function checkCashDrawerLevels(): array
    {
        $threshold = 90; // Percentage
        
        $fullDrawers = DB::table('kiosk_status')
            ->whereRaw('(cash_level / cash_capacity * 100) >= ?', [$threshold])
            ->get();

        $alerts = [];
        foreach ($fullDrawers as $kiosk) {
            // Check if we already sent an alert recently (within 2 hours)
            $recentAlert = DB::table('error_logs')
                ->where('kiosk_id', $kiosk->kiosk_id)
                ->where('error_type', 'cash_drawer_full')
                ->where('created_at', '>', now()->subHours(2))
                ->exists();

            if (!$recentAlert) {
                $percentage = round(($kiosk->cash_level / $kiosk->cash_capacity) * 100);
                $alertData = [
                    'kiosk_id' => $kiosk->kiosk_id,
                    'cash_level' => $percentage,
                    'cash_amount' => $kiosk->cash_amount,
                ];

                $this->smsService->sendAlert('cash_drawer_full', $alertData);
                $this->emailService->sendAlert('cash_drawer_full', $alertData);

                // Log the alert
                DB::table('error_logs')->insert([
                    'kiosk_id' => $kiosk->kiosk_id,
                    'error_type' => 'cash_drawer_full',
                    'severity' => 'medium',
                    'message' => "Cash drawer at {$percentage}% capacity",
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $alerts[] = $kiosk->kiosk_id;
            }
        }

        return ['alerted_kiosks' => $alerts, 'count' => count($alerts)];
    }

    /**
     * Check ECPay balance and send alerts if low
     */
    public function checkECPayBalance(): array
    {
        // Get threshold from settings or default to 5000
        $threshold = (float) DB::table('settings')->where('key', 'low_balance_threshold')->value('value') ?? 5000.00;
        
        $balanceData = $this->ecpayService->getBalance();
        
        if (!$balanceData['success']) {
            Log::warning('Failed to check ECPay balance for monitoring: ' . $balanceData['message']);
            return ['status' => 'failed', 'message' => $balanceData['message']];
        }

        $currentBalance = $balanceData['balance'];
        $alerts = [];

        if ($currentBalance <= $threshold) {
             // Check if we already sent an alert recently (within 4 hours)
             $recentAlert = DB::table('error_logs')
                ->where('error_type', 'ecpay_low_balance')
                ->where('created_at', '>', now()->subHours(4))
                ->exists();

            if (!$recentAlert) {
                $alertData = [
                    'current_balance' => $currentBalance,
                    'threshold' => $threshold,
                    'kiosk_id' => 'ALL', // Global alert
                ];

                $this->smsService->sendAlert('ecpay_low_balance', $alertData);
                $this->emailService->sendAlert('ecpay_low_balance', $alertData);

                // Log the alert
                DB::table('error_logs')->insert([
                    'kiosk_id' => 'system',
                    'error_type' => 'ecpay_low_balance',
                    'severity' => 'high',
                    'message' => "ECPay balance low: ₱" . number_format($currentBalance, 2),
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                $alerts[] = 'system';
            }
        }

        return [
            'balance' => $currentBalance,
            'threshold' => $threshold,
            'alert_sent' => !empty($alerts)
        ];
    }

    /**
     * Check for predicted balance runout.
     * 
     * @return array
     */
    public function checkRunoutPrediction(): array
    {
        $thresholdDays = (int) DB::table('settings')->where('key', 'balance_runout_threshold_days')->value('value') ?? 3;
        $balanceData = $this->ecpayService->getBalance();
        
        $alertSent = false;
        $prediction = [];

        if ($balanceData['success']) {
            $prediction = $this->analyticsService->getEstimatedRunoutTime((float) $balanceData['balance']);
            
            // Only alert if days_left is less than threshold AND we haven't alerted recently (to avoid spam)
            // For now, let's just log it and return the status, preventing spam can be done via cache lock similar to others
            
            if ($prediction['days_left'] <= $thresholdDays) {
                $lockKey = 'alert_runout_sent_' . date('Y-m-d');
                if (!cache()->has($lockKey)) {
                    $message = "⚠️ *Replenishment Alert*: ECPay balance predicted to run out in {$prediction['days_left']} days based on recent usage.";
                    
                    try {
                        // Send SMS to admin
                        $adminPhone = DB::table('users')->where('role', 'admin')->value('phone_number');
                        if ($adminPhone) {
                            $this->smsService->sendSms($adminPhone, $message);
                        }
                        
                        // Send Email
                        $adminEmail = DB::table('users')->where('role', 'admin')->value('email');
                        if ($adminEmail) {
                            $this->emailService->sendEmail(
                                $adminEmail,
                                'Predictive Replenishment Alert',
                                "Your ECPay balance is predicted to run out in {$prediction['days_left']} days.\n" .
                                "Current Balance: ₱" . number_format($balanceData['balance'], 2) . "\n" .
                                "Avg Daily Usage: ₱" . number_format($prediction['daily_usage'], 2)
                            );
                        }

                        Log::warning("Runout prediction alert sent: {$prediction['days_left']} days left.");
                        cache()->put($lockKey, true, now()->addDay()); // Alert once per day
                        $alertSent = true;
                    } catch (\Exception $e) {
                        Log::error("Failed to send runout alert: " . $e->getMessage());
                    }
                }
            }
        }

        return [
            'prediction' => $prediction,
            'alert_sent' => $alertSent
        ];
    }

    /**
     * Run all monitors (call this from a scheduled job)
     */
    public function runAllChecks(): array
    {
        return [
            'offline_check' => $this->checkOfflineKiosks(),
            'cash_drawer_check' => $this->checkCashDrawerLevels(),
            'ecpay_balance_check' => $this->checkECPayBalance(),
            'runout_prediction' => $this->checkRunoutPrediction(),
            'checked_at' => now()->toIso8601String(),
        ];
    }
}
