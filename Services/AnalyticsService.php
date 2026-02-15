<?php

namespace App\Services;

use App\Models\Transaction;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AnalyticsService
{
    /**
     * Calculate the average daily outflow (cash-in transactions) over a period.
     * 
     * @param int $days Number of days to look back
     * @return float Average daily amount (positive value)
     */
    public function getAverageDailyUsage(int $days = 30): float
    {
        // We look for completed cash-in transactions
        // Note: net_amount is what typically gets deducted from ECPay balance
        // If net_amount is not reliable, use amount. 
        // Assuming 'amount' is the user cash-in amount and 'net_amount' is cost to merchant?
        // Let's stick to 'amount' or 'net_amount' based on what drains the wallet.
        // Usually transaction amount drains the ECPay wallet.
        
        $startDate = Carbon::now()->subDays($days);

        // Sum 'net_amount' if available (cost to merchant), else 'amount'
        // But since we can't do conditional sum easily in one go without raw query slightly more complex, 
        // let's assume 'amount' is close enough for estimation, or fetch objects.
        // Actually, let's use sum('amount') for now as it's the customer cash-in.
        // The ECPay deduction is amount - income, or amount + fee?
        // Usually ECPay deducts the load amount. The fee is added on top or deducted from commission.
        // Let's stick to 'amount' as it represents the load value.
        
        $totalUsage = Transaction::where('status', 'completed')
            ->where('created_at', '>=', $startDate)
            ->sum('amount');
        
        if ($days === 0) return 0.0;

        return $totalUsage / $days;
    }

    /**
     * Estimate how many days the current balance will last.
     *
     * @param float $currentBalance
     * @param int $lookbackDays
     * @return array ['days_left' => float, 'daily_usage' => float]
     */
    public function getEstimatedRunoutTime(float $currentBalance, int $lookbackDays = 30): array
    {
        $dailyUsage = $this->getAverageDailyUsage($lookbackDays);

        if ($dailyUsage <= 0) {
            return [
                'days_left' => 999, // Effectively infinite if no usage
                'daily_usage' => 0.0
            ];
        }

        $daysLeft = $currentBalance / $dailyUsage;

        return [
            'days_left' => round($daysLeft, 1),
            'daily_usage' => round($dailyUsage, 2)
        ];
    }
}
