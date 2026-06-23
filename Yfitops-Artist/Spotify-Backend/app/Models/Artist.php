<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Artist extends Model
{
    use HasFactory;

    protected $table = 'artists';
    protected $primaryKey = 'artist_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = 'updated_at';

    protected $fillable = [
        'artist_id',
        'name',
        'bio',
        'verified',
        'profile_image_url',
        'header_image_url',
        'user_id',
    ];

    /**
     * Bootstrap the model and its traits.
     */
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
     * Lấy tất cả bài hát của nghệ sĩ
     */
    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'artist_tracks', 'artist_id', 'track_id')
                    ->withPivot('role');
    }

    /**
     * Lấy tất cả album của nghệ sĩ
     */
    public function albums()
    {
        return $this->hasMany(Album::class, 'artist_id', 'artist_id');
    }

    /**
     * Lấy thông tin người dùng liên kết với nghệ sĩ
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * Lấy tất cả playlists của nghệ sĩ
     */
    public function playlists()
    {
        return $this->hasMany(PlaylistArtist::class, 'artist_id', 'artist_id');
    }

    /**
     * Lấy tất cả thông báo của nghệ sĩ
     */
    public function reportNotifications()
    {
        return $this->hasMany(ReportNotification::class, 'artist_id', 'artist_id');
    }
} 