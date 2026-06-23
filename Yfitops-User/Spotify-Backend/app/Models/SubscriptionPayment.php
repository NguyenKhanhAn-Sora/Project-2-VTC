<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class SubscriptionPayment extends Model
{
    protected $table = 'subscription_payments';
    
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'subscription_id',
        'user_id',
        'payment_method',
        'payment_id',
        'transaction_id',
        'amount',
        'currency',
        'status',
        'payment_date',
        'payer_email',
        'payer_name',
        'payer_id'
    ];

    protected $casts = [
        'payment_date' => 'datetime',
        'amount' => 'decimal:2'
    ];

    protected static function boot()
    {
        parent::boot();
        
        static::creating(function ($model) {
            if (empty($model->id)) {
                $model->id = Str::uuid();
            }
        });
    }

    /**
     * Get the user that made the payment
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * Get the subscription this payment belongs to
     */
    public function subscription(): BelongsTo
    {
        return $this->belongsTo(Subscription::class, 'subscription_id', 'id');
    }

    /**
     * Check if payment is completed
     */
    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    /**
     * Get successful payments for user
     */
    public static function getSuccessfulForUser($userId)
    {
        return static::where('user_id', $userId)
                     ->where('status', 'completed')
                     ->orderBy('payment_date', 'desc')
                     ->get();
    }
}
