<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ContentApproval extends Model
{
    protected $table = 'content_approval';
    protected $primaryKey = 'approval_id';
    public $incrementing = false;
    protected $keyType = 'string';
    
    protected $fillable = [
        'content_type',
        'content_id',
        'status',
        'submitted_at',
        'reviewed_at',
        'reviewed_by',
        'rejection_reason',
        'metadata'
    ];

    protected $casts = [
        'submitted_at' => 'datetime',
        'reviewed_at' => 'datetime',
        'metadata' => 'array'
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->approval_id)) {
                $model->approval_id = self::generateId();
            }
        });
    }

    private static function generateId()
    {
        do {
            $id = mt_rand(100000000, 999999999);
        } while (self::where('approval_id', $id)->exists());
        
        return $id;
    }

    // Relationship với admin
    public function reviewer()
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'user_id');
    }

    // Scopes
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeApproved($query)
    {
        return $query->where('status', 'approved');
    }

    public function scopeRejected($query)
    {
        return $query->where('status', 'rejected');
    }

    public function scopeOfType($query, $type)
    {
        return $query->where('content_type', $type);
    }
} 