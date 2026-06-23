<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Track extends Model
{
    use HasFactory;

    protected $table = 'tracks';
    protected $primaryKey = 'track_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = 'updated_at';

    protected $fillable = [
        'track_id',
        'title',
        'audio_url',
        'trackimage_url',
        'album_id',
        'duration',
        'isrc',
        'track_number',
        'explicit',
        'streams',
        'listeners',
        'views',
        'saves',
        'moderation_status',
        'uploaded_by',
        'submitted_for_approval_at',
        'moderated_at',
        'moderated_by',
        'rejection_reason',
        'moderation_metadata',
        'is_published',
    ];

    protected static function boot()
    {
        parent::boot();
        static::creating(function ($model) {
            if (empty($model->{$model->getKeyName()})) {
                $model->{$model->getKeyName()} = (string) Str::uuid();
            }
        });
    }
    
    /**
     * Lấy các nghệ sĩ liên quan đến track này
     */
    public function artists()
    {
        return $this->belongsToMany(Artist::class, 'artist_tracks', 'track_id', 'artist_id')
                    ->withPivot('role');
    }
    
    /**
     * Lấy album của track
     */
    public function album()
    {
        return $this->belongsTo(Album::class, 'album_id', 'album_id');
    }
    
    /**
     * Lấy các genre của track
     */
    public function genres()
    {
        return $this->belongsToMany(Genre::class, 'track_genres', 'track_id', 'genre_id');
    }
    
    /**
     * Lấy các playlist chứa track này
     */
    public function playlists()
    {
        return $this->belongsToMany(Playlist::class, 'playlist_content', 'content_id', 'playlist_id')
                    ->where('playlist_content.content_type', 'track')
                    ->withPivot('position', 'added_at');
    }

    /**
     * Lấy approval request của track này
     */
    public function approvals()
    {
        return $this->hasMany(ContentApproval::class, 'content_id', 'track_id')
                    ->where('content_type', 'track');
    }

    /**
     * Lấy approval request pending của track này
     */
    public function pendingApproval()
    {
        return $this->hasOne(ContentApproval::class, 'content_id', 'track_id')
                    ->where('content_type', 'track')
                    ->where('status', 'pending');
    }

    /**
     * Kiểm tra xem track đã được approve chưa
     */
    public function isApproved()
    {
        return $this->moderation_status === 'approved' && $this->is_published;
    }

    /**
     * Kiểm tra xem track có đang pending approval không
     */
    public function isPending()
    {
        return $this->moderation_status === 'pending';
    }

    /**
     * Kiểm tra xem track có bị rejected không
     */
    public function isRejected()
    {
        return $this->moderation_status === 'rejected';
    }

    /**
     * Lấy thông tin người upload track
     */
    public function uploader()
    {
        return $this->belongsTo(User::class, 'uploaded_by', 'user_id');
    }

    /**
     * Lấy thông tin admin đã kiểm duyệt
     */
    public function moderator()
    {
        return $this->belongsTo(User::class, 'moderated_by', 'user_id');
    }

    /**
     * Scope để lấy only approved tracks
     */
    public function scopeApproved($query)
    {
        return $query->where('moderation_status', 'approved')
                    ->where('is_published', true);
    }

    /**
     * Scope để lấy pending tracks
     */
    public function scopePending($query)
    {
        return $query->where('moderation_status', 'pending');
    }

    /**
     * Scope để lấy rejected tracks
     */
    public function scopeRejected($query)
    {
        return $query->where('moderation_status', 'rejected');
    }

    /**
     * Lấy các báo cáo vi phạm của track
     */
    public function reports()
    {
        return $this->hasMany(TrackReport::class, 'track_id', 'track_id');
    }

    /**
     * Lấy các vi phạm của track
     */
    public function violations()
    {
        return $this->hasMany(TrackViolation::class, 'track_id', 'track_id');
    }

    /**
     * Lấy các vi phạm đang hoạt động của track
     */
    public function activeViolations()
    {
        return $this->hasMany(TrackViolation::class, 'track_id', 'track_id')
                    ->where('is_active', true);
    }

    /**
     * Lấy lịch sử khôi phục của track
     */
    public function restorations()
    {
        return $this->hasMany(TrackRestorationHistory::class, 'track_id', 'track_id');
    }

    /**
     * Kiểm tra xem track có bị ban không
     */
    public function isBanned()
    {
        return $this->activeViolations()
                    ->whereIn('action_type', ['temporary_ban', 'permanent_ban', 'content_removal'])
                    ->exists();
    }

    /**
     * Cast moderation_metadata as array
     */
    protected $casts = [
        'moderation_metadata' => 'array',
        'explicit' => 'boolean',
        'is_published' => 'boolean',
        'submitted_for_approval_at' => 'datetime',
        'moderated_at' => 'datetime',
    ];
} 