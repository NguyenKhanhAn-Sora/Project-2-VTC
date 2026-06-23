<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Subscription;
use App\Models\SubscriptionPayment;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Carbon\Carbon;

class PaymentController extends Controller
{
    /**
     * Process PayPal payment and upgrade user to premium
     */
    public function processPayPalPayment(Request $request)
    {
        try {
            $request->validate([
                'order_id' => 'required|string',
                'payment_id' => 'required|string',
                'status' => 'required|string',
                'amount' => 'required|numeric',
                'currency' => 'required|string',
                'payer_info' => 'required|array'
            ]);

            $user = $request->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            // Check if payment was successful
            if ($request->status !== 'COMPLETED' && $request->status !== 'APPROVED') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Payment not completed'
                ], 400);
            }

            DB::beginTransaction();

            try {
                // Check if user already has an active subscription
                $existingSubscription = Subscription::where('user_id', $user->user_id)
                    ->where('status', 'active')
                    ->first();

                if ($existingSubscription) {
                    return response()->json([
                        'status' => 'error',
                        'message' => 'User already has an active subscription'
                    ], 400);
                }

                // Create subscription record
                $subscription = Subscription::create([
                    'id' => Str::uuid(),
                    'user_id' => $user->user_id,
                    'plan_type' => 'premium',
                    'status' => 'active',
                    'start_date' => Carbon::now(),
                    'end_date' => Carbon::now()->addMonth(), // 1 month subscription
                    'auto_renew' => true,
                    'payment_method' => 'paypal',
                    'amount' => $request->amount,
                    'currency' => $request->currency
                ]);

                // Create payment record
                $payment = SubscriptionPayment::create([
                    'id' => Str::uuid(),
                    'subscription_id' => $subscription->id,
                    'user_id' => $user->user_id,
                    'payment_method' => 'paypal',
                    'payment_id' => $request->payment_id,
                    'transaction_id' => $request->order_id,
                    'amount' => $request->amount,
                    'currency' => $request->currency,
                    'status' => 'completed',
                    'payment_date' => Carbon::now(),
                    'payer_email' => $request->payer_info['email'] ?? '',
                    'payer_name' => isset($request->payer_info['name']) 
                        ? ($request->payer_info['name']['given_name'] ?? '') . ' ' . ($request->payer_info['name']['surname'] ?? '')
                        : '',
                    'payer_id' => $request->payer_info['payer_id'] ?? ''
                ]);

                // Update user account type to premium
                $user->update([
                    'account_type' => 'premium'
                ]);

                DB::commit();

                Log::info('PayPal payment processed successfully', [
                    'user_id' => $user->user_id,
                    'subscription_id' => $subscription->id,
                    'payment_id' => $payment->id,
                    'amount' => $request->amount
                ]);

                return response()->json([
                    'status' => 'success',
                    'message' => 'Payment processed successfully. Welcome to Premium!',
                    'data' => [
                        'subscription_id' => $subscription->id,
                        'payment_id' => $payment->id,
                        'account_type' => 'premium',
                        'subscription_end_date' => $subscription->end_date->toDateString()
                    ]
                ]);

            } catch (\Exception $e) {
                DB::rollBack();
                throw $e;
            }

        } catch (\Exception $e) {
            Log::error('PayPal payment processing failed', [
                'error' => $e->getMessage(),
                'user_id' => $request->user()->user_id ?? null,
                'request_data' => $request->all()
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Payment processing failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get user's subscription status
     */
    public function getSubscriptionStatus(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            $subscription = Subscription::where('user_id', $user->user_id)
                ->where('status', 'active')
                ->first();

            if (!$subscription) {
                return response()->json([
                    'status' => 'success',
                    'data' => [
                        'has_subscription' => false,
                        'account_type' => $user->account_type ?? 'free'
                    ]
                ]);
            }

            return response()->json([
                'status' => 'success',
                'data' => [
                    'has_subscription' => true,
                    'account_type' => $user->account_type,
                    'plan_type' => $subscription->plan_type,
                    'status' => $subscription->status,
                    'start_date' => $subscription->start_date->toDateString(),
                    'end_date' => $subscription->end_date->toDateString(),
                    'auto_renew' => $subscription->auto_renew,
                    'payment_method' => $subscription->payment_method
                ]
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching subscription status', [
                'error' => $e->getMessage(),
                'user_id' => $request->user()->user_id ?? null
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch subscription status'
            ], 500);
        }
    }

    /**
     * Get user's payment history
     */
    public function getPaymentHistory(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            $payments = SubscriptionPayment::where('user_id', $user->user_id)
                ->orderBy('payment_date', 'desc')
                ->get()
                ->map(function ($payment) {
                    return [
                        'id' => $payment->id,
                        'amount' => $payment->amount,
                        'currency' => $payment->currency,
                        'status' => $payment->status,
                        'payment_method' => $payment->payment_method,
                        'payment_date' => $payment->payment_date->toDateString(),
                        'transaction_id' => $payment->transaction_id
                    ];
                });

            return response()->json([
                'status' => 'success',
                'data' => $payments
            ]);

        } catch (\Exception $e) {
            Log::error('Error fetching payment history', [
                'error' => $e->getMessage(),
                'user_id' => $request->user()->user_id ?? null
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch payment history'
            ], 500);
        }
    }

    /**
     * Cancel subscription
     */
    public function cancelSubscription(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'User not authenticated'
                ], 401);
            }

            $subscription = Subscription::where('user_id', $user->user_id)
                ->where('status', 'active')
                ->first();

            if (!$subscription) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'No active subscription found'
                ], 404);
            }

            DB::beginTransaction();

            try {
                // Update subscription status
                $subscription->update([
                    'status' => 'cancelled',
                    'auto_renew' => false
                ]);

                // Update user account type back to free
                $user->update([
                    'account_type' => 'free'
                ]);

                DB::commit();

                Log::info('Subscription cancelled successfully', [
                    'user_id' => $user->user_id,
                    'subscription_id' => $subscription->id
                ]);

                return response()->json([
                    'status' => 'success',
                    'message' => 'Subscription cancelled successfully',
                    'data' => [
                        'account_type' => 'free',
                        'cancelled_date' => Carbon::now()->toDateString()
                    ]
                ]);

            } catch (\Exception $e) {
                DB::rollBack();
                throw $e;
            }

        } catch (\Exception $e) {
            Log::error('Error cancelling subscription', [
                'error' => $e->getMessage(),
                'user_id' => $request->user()->user_id ?? null
            ]);

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to cancel subscription'
            ], 500);
        }
    }
}
