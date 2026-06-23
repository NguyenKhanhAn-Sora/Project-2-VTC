<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TrackReport extends Model
{
    protected $table = 'track_reports';
    protected $primaryKey = 'report_id';
    public $incrementing = false;
    protected $keyType = 'string';
    
    // Disable Laravel's automatic timestamp management since we're using custom column names
    public $timestamps = false;
    
    protected $fillable = [
        'report_id',
        'user_id',
        'track_id',
        'reason',
        'additional_details',
        'report_date',
        'status'
    ];
    
    protected $casts = [
        'report_date' => 'datetime',
        'resolved_at' => 'datetime',
    ];
    
    // Boot method to generate UUID for report_id
    protected static function boot()
    {
        parent::boot();
        
        static::creating(function ($model) {
            if (empty($model->report_id)) {
                $model->report_id = (string) Str::uuid();
            }
            
            if (empty($model->report_date)) {
                $model->report_date = now();
            }
            
            if (empty($model->status)) {
                $model->status = 'pending';
            }
        });
    }
    
    // Relationships
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }
    
    public function track()
    {
        return $this->belongsTo(Track::class, 'track_id', 'track_id');
    }
    
    // Scopes
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }
    
    public function scopeInvestigating($query)
    {
        return $query->where('status', 'investigating');
    }
    
    public function scopeResolved($query)
    {
        return $query->whereIn('status', ['resolved_valid', 'resolved_invalid']);
    }
    
    public function scopeByReason($query, $reason)
    {
        return $query->where('reason', $reason);
    }
    
    public function scopeByTrack($query, $trackId)
    {
        return $query->where('track_id', $trackId);
    }
    
    public function scopeByUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }
    
    // Helper methods
    public function isResolved()
    {
        return in_array($this->status, ['resolved_valid', 'resolved_invalid', 'dismissed']);
    }
    
    public function isPending()
    {
        return $this->status === 'pending';
    }
    
    public function isUnderInvestigation()
    {
        return $this->status === 'investigating';
    }
    
    // Get human readable reason
    public function getReasonLabelAttribute()
    {
        $reasons = [
            'copyright' => 'Copyright Violation',
            'inappropriate_content' => 'Inappropriate Content',
            'spam' => 'Spam',
            'hate_speech' => 'Hate Speech',
            'violence' => 'Violence',
            'other' => 'Other'
        ];
        
        return $reasons[$this->reason] ?? $this->reason;
    }
    
    // Get human readable status
    public function getStatusLabelAttribute()
    {
        $statuses = [
            'pending' => 'Pending Review',
            'investigating' => 'Under Investigation',
            'resolved_valid' => 'Resolved - Valid Report',
            'resolved_invalid' => 'Resolved - Invalid Report',
            'dismissed' => 'Dismissed'
        ];
        
        return $statuses[$this->status] ?? $this->status;
    }
}
