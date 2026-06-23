<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Creator extends Model
{
    use HasFactory;

    protected $table = 'creator';
    protected $primaryKey = 'creator_id';
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = true;
    const CREATED_AT = 'created_at';
    const UPDATED_AT = 'updated_at';

    protected $fillable = [
        'creator_id',
        'user_id',
        'creator_name',
        'description',
        'creator_avata_url',
        'publisher_name',
        'language',
        'creator_category',
        'explicit',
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
     * Lấy thông tin người dùng liên kết với creator
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'user_id');
    }

    /**
     * Lấy tất cả podcasts của creator
     */
    public function podcasts()
    {
        return $this->hasMany(Podcast::class, 'creator_id', 'creator_id');
    }
} 