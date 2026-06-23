<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AdminAuditLog extends Model
{
    protected $table = 'admin_audit_log';
    protected $primaryKey = 'log_id';
    public $incrementing = true;
    
    protected $fillable = [
        'admin_id',
        'action_type',
        'content_type',
        'content_id',
        'action_time',
        'details'
    ];

    protected $casts = [
        'action_time' => 'datetime',
        'details' => 'array'
    ];

    public $timestamps = false;

    // Relationship với admin
    public function admin()
    {
        return $this->belongsTo(User::class, 'admin_id', 'user_id');
    }

    // Static method để tạo log
    public static function createLog($adminId, $actionType, $contentType, $contentId, $details = null)
    {
        return self::create([
            'admin_id' => $adminId,
            'action_type' => $actionType,
            'content_type' => $contentType,
            'content_id' => $contentId,
            'action_time' => now(),
            'details' => $details
        ]);
    }
} 