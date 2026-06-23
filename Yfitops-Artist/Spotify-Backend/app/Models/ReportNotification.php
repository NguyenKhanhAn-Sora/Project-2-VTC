<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class ReportNotification extends Model
{
    use HasFactory;

    protected $table = 'report_notifications';
    protected $primaryKey = 'notification_id';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'notification_id',
        'artist_id',
        'track_id',
        'violation_id',
        'restoration_id',
        'notification_type',
        'title',
        'message',
        'additional_data',
        'is_read',
        'read_at',
        'priority'
    ];

    protected $casts = [
        'additional_data' => 'array',
        'is_read' => 'boolean',
        'read_at' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    // Automatically generate UUID when creating
    protected static function boot()
    {
        parent::boot();
        
        static::creating(function ($model) {
            if (empty($model->notification_id)) {
                $model->notification_id = Str::uuid()->toString();
            }
        });
    }

    // Relationships
    public function artist()
    {
        return $this->belongsTo(Artist::class, 'artist_id', 'artist_id');
    }

    public function track()
    {
        return $this->belongsTo(Track::class, 'track_id', 'track_id');
    }

    public function violation()
    {
        return $this->belongsTo(TrackViolation::class, 'violation_id', 'violation_id');
    }

    public function restoration()
    {
        return $this->belongsTo(TrackRestorationHistory::class, 'restoration_id', 'restoration_id');
    }

    // Scopes
    public function scopeUnread($query)
    {
        return $query->where('is_read', false);
    }

    public function scopeRead($query)  
    {
        return $query->where('is_read', true);
    }

    public function scopeByType($query, $type)
    {
        return $query->where('notification_type', $type);
    }

    public function scopeByPriority($query, $priority)
    {
        return $query->where('priority', $priority);
    }

    // Helper methods
    public function markAsRead()
    {
        $this->update([
            'is_read' => true,
            'read_at' => now()
        ]);
    }

    public function markAsUnread()
    {
        $this->update([
            'is_read' => false,
            'read_at' => null
        ]);
    }

    /**
     * Tạo thông báo track đã được khôi phục
     */
    public static function createTrackRestoredNotification($track, $restoration, $admin)
    {
        // Lấy danh sách tất cả nghệ sĩ của track
        $artists = $track->artists ?? $track->load('artists')->artists;

        foreach ($artists as $artist) {
            self::create([
                'artist_id' => $artist->artist_id,
                'track_id' => $track->track_id,
                'restoration_id' => $restoration->restoration_id,
                'notification_type' => 'track_restored',
                'title' => 'Track đã được khôi phục',
                'message' => "Track '{$track->title}' của bạn đã được khôi phục bởi admin. Lý do: {$restoration->restoration_reason}",
                'additional_data' => [
                    'track_title' => $track->title,
                    'admin_name' => $admin->display_name ?? 'Admin',
                    'restoration_reason' => $restoration->restoration_reason,
                    'restoration_notes' => $restoration->restoration_notes,
                    'restored_at' => $restoration->restored_at ? $restoration->restored_at->toISOString() : now()->toISOString()
                ],
                'priority' => 'high',
                'is_read' => false
            ]);
        }
    }

    /**
     * Tạo thông báo track bị cấm
     */
    public static function createTrackBannedNotification($track, $violation, $admin)
    {
        // Lấy danh sách tất cả nghệ sĩ của track
        $artists = $track->artists ?? $track->load('artists')->artists;

        foreach ($artists as $artist) {
            self::create([
                'artist_id' => $artist->artist_id,
                'track_id' => $track->track_id,
                'violation_id' => $violation->violation_id,
                'notification_type' => 'track_banned',
                'title' => 'Track đã bị cấm',
                'message' => "Track '{$track->title}' của bạn đã bị cấm do vi phạm. Lý do: {$violation->action_reason}",
                'additional_data' => [
                    'track_title' => $track->title,
                    'admin_name' => $admin->display_name ?? 'Admin',
                    'action_type' => $violation->action_type,
                    'violation_type' => $violation->violation_type,
                    'violation_details' => $violation->violation_details,
                    'action_reason' => $violation->action_reason,
                    'ban_start_date' => $violation->ban_start_date ? $violation->ban_start_date->toISOString() : null,
                    'ban_end_date' => $violation->ban_end_date ? $violation->ban_end_date->toISOString() : null
                ],
                'priority' => 'urgent',
                'is_read' => false
            ]);
        }
    }
} 