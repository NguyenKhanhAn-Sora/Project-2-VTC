<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TrackRestorationHistory extends Model
{
    use HasFactory;

    protected $table = 'track_restoration_history';
    protected $primaryKey = 'restoration_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'restoration_id',
        'track_id',
        'violation_id',
        'restored_at',
        'restored_by',
        'restoration_reason',
        'restoration_notes'
    ];

    protected $casts = [
        'restored_at' => 'datetime',
    ];

    // Automatically generate UUID when creating
    protected static function boot()
    {
        parent::boot();
        
        static::creating(function ($model) {
            if (empty($model->restoration_id)) {
                $model->restoration_id = Str::uuid()->toString();
            }
        });
    }

    // Relationships
    public function track()
    {
        return $this->belongsTo(Track::class, 'track_id', 'track_id');
    }

    public function violation()
    {
        return $this->belongsTo(TrackViolation::class, 'violation_id', 'violation_id');
    }

    public function admin()
    {
        return $this->belongsTo(Admin::class, 'restored_by', 'admin_id');
    }
} 