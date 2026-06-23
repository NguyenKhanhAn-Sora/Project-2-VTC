<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class UserStatusController extends Controller
{
    /**
     * Quick check for user premium status
     */
    public function checkPremiumStatus(Request $request)
    {
        try {
            $user = $request->user();
            
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Authentication required',
                    'is_premium' => false
                ], 401);
            }

            $isPremium = $user->account_type === 'premium';
            
            return response()->json([
                'status' => 'success',
                'is_premium' => $isPremium,
                'account_type' => $user->account_type,
                'user_id' => $user->user_id
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to check premium status',
                'is_premium' => false
            ], 500);
        }
    }
}
