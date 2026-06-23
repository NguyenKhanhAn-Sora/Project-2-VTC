<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TrackReport extends Model
{
    use HasFactory;

    protected $table = 'track_reports';
    protected $primaryKey = 'report_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'report_id',
        'user_id',
        'track_id',
        'reason',
        'additional_details',
        'report_date',
        'status',
        'resolution_note',
        'resolved_at',
        'resolved_by'
    ];

    protected $casts = [
        'report_date' => 'datetime',
        'resolved_at' => 'datetime',
    ];

    // Automatically generate UUID when creating
    protected static function boot()
    {
        parent::boot();
        
        static::creating(function ($model) {
            if (empty($model->report_id)) {
                $model->report_id = Str::uuid()->toString();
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

    public function admin()
    {
        return $this->belongsTo(Admin::class, 'resolved_by', 'admin_id');
    }

    // Scopes
    public function scopePending($query)
    {
        return $query->where('status', 'pending');
    }

    public function scopeResolved($query)
    {
        return $query->whereIn('status', ['resolved_valid', 'resolved_invalid', 'dismissed']);
    }

    public function scopeInvestigating($query)
    {
        return $query->where('status', 'investigating');
    }
} 