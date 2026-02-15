<?php

namespace App\Services;

use App\Models\ApiLog;
use App\Models\ErrorLog;
use App\Models\Transaction;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ECPayService
{
    private string $baseUrl;
    private string $merchantId;
    private string $secretKey;
    private bool $isSimulation;

    public function __construct()
    {
        $settings = \App\Models\Setting::whereIn('key', [
            'ecpay_base_url', 
            'ecpay_merchant_id', 
            'ecpay_secret_key', 
            'ecpay_simulation_mode'
        ])->pluck('value', 'key')->toArray();

        $this->baseUrl = $settings['ecpay_base_url'] ?? config('ecpay.base_url', 'https://api.ecpay.com.ph');
        $this->merchantId = $settings['ecpay_merchant_id'] ?? config('ecpay.merchant_id', 'TEST_MERCHANT');
        $this->secretKey = $settings['ecpay_secret_key'] ?? config('ecpay.secret_key', 'TEST_SECRET');
        
        $simMode = $settings['ecpay_simulation_mode'] ?? null;
        if ($simMode !== null) {
            $this->isSimulation = $simMode === 'true' || $simMode === '1';
        } else {
            $this->isSimulation = config('ecpay.simulation_mode', true);
        }
    }

    /**
     * Process a cash-in transaction
     */
    public function processCashIn(Transaction $transaction): array
    {
        if ($this->isSimulation) {
            return $this->simulateCashIn($transaction);
        }

        $startTime = microtime(true);
        $endpoint = '/v1/cash-in/process';

        try {
            $requestData = $this->buildCashInRequest($transaction);
            
            $response = Http::withHeaders($this->getHeaders())
                ->timeout(30)
                ->post($this->baseUrl . $endpoint, $requestData);

            $durationMs = (int)((microtime(true) - $startTime) * 1000);

            // Log the API call
            ApiLog::logSuccess(
                $endpoint,
                $requestData,
                $response->body(),
                $response->status(),
                $durationMs,
                $transaction->id
            );

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'success' => true,
                    'ecpay_ref' => $data['reference_number'] ?? null,
                    'message' => $data['message'] ?? 'Transaction successful',
                    'data' => $data,
                ];
            }

            return [
                'success' => false,
                'message' => $response->json('message') ?? 'Transaction failed',
                'error_code' => $response->json('error_code'),
            ];

        } catch (\Exception $e) {
            $durationMs = (int)((microtime(true) - $startTime) * 1000);

            ApiLog::logError(
                $endpoint,
                $requestData ?? [],
                $e->getMessage(),
                $durationMs,
                $transaction->id
            );

            ErrorLog::logApi(
                'ECPay cash-in failed: ' . $e->getMessage(),
                $transaction->id,
                $e->getTraceAsString(),
                'high'
            );

            return [
                'success' => false,
                'message' => 'Network error: ' . $e->getMessage(),
                'error_code' => 'NETWORK_ERROR',
            ];
        }
    }

    /**
     * Validate an account before processing
     */
    public function validateAccount(string $walletType, string $accountNumber): array
    {
        if ($this->isSimulation) {
            return $this->simulateValidation($walletType, $accountNumber);
        }

        $endpoint = '/v1/account/validate';

        try {
            $response = Http::withHeaders($this->getHeaders())
                ->timeout(15)
                ->post($this->baseUrl . $endpoint, [
                    'wallet_type' => $this->mapWalletType($walletType),
                    'account_number' => $accountNumber,
                ]);

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'valid' => $data['valid'] ?? false,
                    'account_name' => $data['account_name'] ?? null,
                    'message' => $data['message'] ?? 'Account validated',
                ];
            }

            return [
                'valid' => false,
                'message' => $response->json('message') ?? 'Validation failed',
            ];

        } catch (\Exception $e) {
            Log::error('ECPay validation failed', ['error' => $e->getMessage()]);
            return [
                'valid' => false,
                'message' => 'Validation service unavailable',
            ];
        }
    }

    /**
     * Check transaction status
     */
    public function checkStatus(string $transactionRef): array
    {
        if ($this->isSimulation) {
            return ['status' => 'completed', 'message' => 'Simulated status'];
        }

        $endpoint = '/v1/transaction/status';

        try {
            $response = Http::withHeaders($this->getHeaders())
                ->timeout(15)
                ->get($this->baseUrl . $endpoint, [
                    'reference' => $transactionRef,
                ]);

            return $response->json();

        } catch (\Exception $e) {
            return [
                'status' => 'unknown',
                'message' => 'Status check failed: ' . $e->getMessage(),
            ];
        }
    }

    /**
     * Simulate cash-in for development
     */
    private function simulateCashIn(Transaction $transaction): array
    {
        // Simulate processing delay
        usleep(500000); // 500ms

        // 95% success rate in simulation
        $isSuccess = rand(1, 100) <= 95;

        if ($isSuccess) {
            $ecpayRef = 'SIM-' . strtoupper(substr(md5(uniqid()), 0, 12));
            
            return [
                'success' => true,
                'ecpay_ref' => $ecpayRef,
                'message' => 'Simulated transaction successful',
                'data' => [
                    'reference_number' => $ecpayRef,
                    'amount' => $transaction->amount,
                    'account_number' => $transaction->account_number,
                    'processed_at' => now()->toIso8601String(),
                ],
            ];
        }

        return [
            'success' => false,
            'message' => 'Simulated transaction failed (random failure)',
            'error_code' => 'SIM_FAILURE',
        ];
    }

    /**
     * Simulate account validation for development
     */
    private function simulateValidation(string $walletType, string $accountNumber): array
    {
        usleep(200000); // 200ms

        // Validate phone number format for all types (Wallets & Load)
        if (preg_match('/_load$/', $walletType) || in_array($walletType, ['gcash', 'maya'])) {
            if (!preg_match('/^09\d{9}$/', $accountNumber)) {
                return [
                    'valid' => false,
                    'message' => 'Invalid phone number format',
                ];
            }
        }

        return [
            'valid' => true,
            'account_name' => 'SIMULATED USER',
            'message' => 'Account validated (simulation)',
        ];
    }

    /**
     * Build the cash-in request payload
     */
    private function buildCashInRequest(Transaction $transaction): array
    {
        return [
            'merchant_id' => $this->merchantId,
            'reference_number' => $transaction->transaction_ref,
            'biller_code' => $this->mapWalletType($transaction->wallet_type),
            'account_number' => $transaction->account_number,
            'amount' => $transaction->amount,
            'fee' => $transaction->fee,
            'timestamp' => now()->toIso8601String(),
            'signature' => $this->generateSignature($transaction),
        ];
    }

    /**
     * Map wallet type to ECPay biller code
     */
    private function mapWalletType(string $walletType): string
    {
        return match ($walletType) {
            'gcash' => 'GCSHIN',
            'maya' => 'PAYMAYA',
            'globe_load' => 'GLOBE_LOAD',
            'tm_load' => 'TM_LOAD',
            'smart_load' => 'SMART_LOAD',
            'tnt_load' => 'TNT_LOAD',
            'dito_load' => 'DITO_LOAD',
            default => 'UNKNOWN',
        };
    }

    /**
     * Generate request signature
     */
    private function generateSignature(Transaction $transaction): string
    {
        $data = implode('|', [
            $this->merchantId,
            $transaction->transaction_ref,
            $transaction->amount,
            now()->format('YmdHis'),
        ]);

        return hash_hmac('sha256', $data, $this->secretKey);
    }

    /**
     * Get API headers
     */
    private function getHeaders(): array
    {
        return [
            'Content-Type' => 'application/json',
            'X-Merchant-Id' => $this->merchantId,
            'X-Timestamp' => now()->toIso8601String(),
            'Authorization' => 'Bearer ' . base64_encode($this->merchantId . ':' . $this->secretKey),
        ];
    }

    /**
     * Check if simulation mode is enabled
     */
    /**
     * Get current ECPay account balance
     */
    public function getBalance(): array
    {
        if ($this->isSimulation) {
            return [
                'success' => true,
                'balance' => 40000.00,
                'currency' => 'PHP',
                'timestamp' => now()->toIso8601String()
            ];
        }

        $endpoint = '/v1/account/balance';

        try {
            $response = Http::withHeaders($this->getHeaders())
                ->timeout(15)
                ->get($this->baseUrl . $endpoint);

            if ($response->successful()) {
                $data = $response->json();
                return [
                    'success' => true,
                    'balance' => (float) ($data['balance'] ?? 0),
                    'currency' => $data['currency'] ?? 'PHP',
                    'message' => 'Balance retrieved successfully',
                ];
            }

            return [
                'success' => false,
                'message' => $response->json('message') ?? 'Failed to retrieve balance',
                'balance' => 0.00,
            ];

        } catch (\Exception $e) {
            Log::error('ECPay balance check failed', ['error' => $e->getMessage()]);
            return [
                'success' => false,
                'message' => 'Balance check unavailable: ' . $e->getMessage(),
                'balance' => 0.00,
            ];
        }
    }

    /**
     * Check if simulation mode is active
     */
    public function isSimulationMode(): bool
    {
        return $this->isSimulation;
    }

    /**
     * Check if balance is sufficient for a transaction
     */
    public function checkBalance(float $amount): bool
    {
        $balanceData = $this->getBalance();
        
        if (!$balanceData['success']) {
            // In case of error, decided strategy: 
            // - If strict, return false.
            // - If lenient, return true and risk failure at transaction time.
            // Let's go strict to be safe.
            return false;
        }

        return $balanceData['balance'] >= $amount;
    }
}
