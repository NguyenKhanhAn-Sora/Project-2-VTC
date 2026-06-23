<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Playlist extends Model
{
    use HasFactory;

    protected $table = 'playlists';
    protected $primaryKey = 'playlist_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = 'updated_at';

    protected $fillable = [
        'playlist_id',
        'title',
        'description',
        'user_id',
        'is_public',
        'playlist_image_url',
        'content_type',
    ];

    protected $casts = [
        'is_public' => 'boolean',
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
     * Lấy user sở hữu playlist
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * Lấy các bài hát trong playlist
     */
    public function tracks()
    {
        return $this->belongsToMany(Track::class, 'playlist_content', 'playlist_id', 'content_id')
                    ->where('playlist_content.content_type', 'track')
                    ->withPivot(['position', 'added_at'])
                    ->orderBy('playlist_content.position', 'asc');
    }

    /**
     * Lấy các podcast trong playlist
     */
    public function podcasts()
    {
        return $this->belongsToMany(Podcast::class, 'playlist_content', 'playlist_id', 'content_id')
                    ->where('playlist_content.content_type', 'podcast')
                    ->withPivot(['position', 'added_at'])
                    ->orderBy('playlist_content.position', 'asc');
    }

    /**
     * Lấy số lượng người theo dõi playlist
     */
    public function followers()
    {
        return $this->belongsToMany(User::class, 'user_follows_playlists', 'playlist_id', 'user_id')
                    ->withPivot('save_at');
    }
} 