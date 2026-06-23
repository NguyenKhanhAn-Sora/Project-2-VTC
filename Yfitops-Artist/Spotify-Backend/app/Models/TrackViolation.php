<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TrackViolation extends Model
{
    use HasFactory;

    protected $table = 'track_violations';
    protected $primaryKey = 'violation_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'violation_id',
        'track_id',
        'report_id',
        'violation_type',
        'action_type',
        'violation_details',
        'violation_date',
        'actioned_by',
        'action_reason',
        'ban_start_date',
        'ban_end_date',
        'is_active'
    ];

    protected $casts = [
        'violation_date' => 'datetime',
        'ban_start_date' => 'datetime',
        'ban_end_date' => 'datetime',
        'is_active' => 'boolean'
    ];

    // Automatically generate UUID when creating
    protected static function boot()
    {
        parent::boot();
        
        static::creating(function ($model) {
            if (empty($model->violation_id)) {
                $model->violation_id = Str::uuid()->toString();
            }
        });
    }

    // Relationships
    public function track()
    {
        return $this->belongsTo(Track::class, 'track_id', 'track_id');
    }

    public function report()
    {
        return $this->belongsTo(TrackReport::class, 'report_id', 'report_id');
    }

    public function admin()
    {
        return $this->belongsTo(Admin::class, 'actioned_by', 'admin_id');
    }

    public function restorations()
    {
        return $this->hasMany(TrackRestorationHistory::class, 'violation_id', 'violation_id');
    }

    // Scopes
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeInactive($query)
    {
        return $query->where('is_active', false);
    }

    public function scopeBanned($query)
    {
        return $query->whereIn('action_type', ['temporary_ban', 'permanent_ban'])
                    ->where('is_active', true);
    }
} 