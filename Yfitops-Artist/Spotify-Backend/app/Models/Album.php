<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Album extends Model
{
    use HasFactory;

    protected $table = 'albums';
    protected $primaryKey = 'album_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = 'updated_at';

    protected $fillable = [
        'album_id',
        'artist_id',
        'title',
        'release_date',
        'album_image_url',
        'album_type',
        'total_tracks',
    ];

    protected $casts = [
        'release_date' => 'date',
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
     * Lấy nghệ sĩ chính của album
     */
    public function artist()
    {
        return $this->belongsTo(Artist::class, 'artist_id', 'artist_id');
    }

    /**
     * Lấy tất cả bài hát trong album
     */
    public function tracks()
    {
        return $this->hasMany(Track::class, 'album_id', 'album_id')
                    ->orderBy('track_number', 'asc');
    }
    
    /**
     * Lấy các user đã lưu album này
     */
    public function savedByUsers()
    {
        return $this->belongsToMany(User::class, 'user_saves_albums', 'album_id', 'user_id')
                    ->withPivot('saved_at');
    }
} 