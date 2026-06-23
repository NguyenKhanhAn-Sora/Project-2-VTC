<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Podcast extends Model
{
    use HasFactory;

    protected $table = 'podcast';
    protected $primaryKey = 'podcast_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    protected $fillable = [
        'podcast_id',
        'creator_id',
        'title',
        'podcast_image_url',
        'publisher_name',
        'description',
        'duration',
        'release_date',
        'audio_url',
        'explicit',
        'genre_id',
        'status',
    ];

    protected $casts = [
        'explicit' => 'boolean',
        'release_date' => 'datetime',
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
     * Lấy creator của podcast
     */
    public function creator()
    {
        return $this->belongsTo(Creator::class, 'creator_id', 'creator_id');
    }

    /**
     * Lấy genre của podcast
     */
    public function genre()
    {
        return $this->belongsTo(Genre::class, 'genre_id', 'genre_id');
    }

    /**
     * Lấy các playlist chứa podcast này
     */
    public function playlists()
    {
        return $this->belongsToMany(Playlist::class, 'playlist_content', 'content_id', 'playlist_id')
                    ->where('playlist_content.content_type', 'podcast')
                    ->withPivot('position', 'added_at');
    }

    /**
     * Kiểm tra xem podcast có bị ban không
     */
    public function isBanned()
    {
        return $this->status === 'banned';
    }

    /**
     * Kiểm tra xem podcast có đang published không
     */
    public function isPublished()
    {
        return $this->status === 'published';
    }

    /**
     * Scope để lấy only published podcasts
     */
    public function scopePublished($query)
    {
        return $query->where('status', 'published');
    }

    /**
     * Scope để lấy banned podcasts
     */
    public function scopeBanned($query)
    {
        return $query->where('status', 'banned');
    }

    /**
     * Scope để lấy draft podcasts
     */
    public function scopeDraft($query)
    {
        return $query->where('status', 'draft');
    }
} 