<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Support\Str;

class User extends Authenticatable implements MustVerifyEmail
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The table associated with the model.
     *
     * @var string
     */
    protected $table = 'users';

    /**
     * The primary key associated with the table.
     *
     * @var string
     */
    protected $primaryKey = 'user_id';

    /**
     * Indicates if the model's ID is auto-incrementing.
     *
     * @var bool
     */
    public $incrementing = false;

    /**
     * The "type" of the auto-incrementing ID.
     *
     * @var string
     */
    protected $keyType = 'string';

    /**
     * Indicates if the model should be timestamped.
     * Use the column name from your migration if different or set to false if none.
     * @var bool
     */
    public $timestamps = true;
    const CREATED_AT = 'created_at'; // Tên cột created_at tùy chỉnh trong DB
    const UPDATED_AT = 'updated_at'; // Tên cột updated_at tùy chỉnh trong DB

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'email',
        'password_hash',
        'display_name',
        'date_of_birth',
        'country',
        'gender',
        'profile_image_url',
        'account_type',
        'email_verified_at',
        'google_id',
        'role',
        'remember_token',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password_hash',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date_of_birth' => 'date',
            'created_at' => 'datetime',
            'updated_at' => 'datetime',
        ];
    }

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
     * Get the name of the password attribute for the user.
     *
     * @return string
     */
    public function getAuthPasswordName()
    {
        return 'password_hash';
    }
    
    /**
     * Get the email for password reset.
     *
     * @return string
     */
    public function getEmailForPasswordReset()
    {
        return $this->email;
    }

    /**
     * Route notifications for the mail channel.
     *
     * @param  \Illuminate\Notifications\Notification  $notification
     * @return string
     */
    public function routeNotificationForMail($notification)
    {
        return $this->email;
    }

    /**
     * Get the password for the user.
     *
     * @return string
     */
    public function getAuthPassword()
    {
        return $this->password_hash;
    }

    /**
     * Check if the user is an admin.
     *
     * @return bool
     */
    public function isAdmin()
    {
        return $this->role === 'admin';
    }
    
    /**
     * Check if the user is an artist.
     *
     * @return bool
     */
    public function isArtist()
    {
        return $this->role === 'artist';
    }
    
    /**
     * Get the artist applications for the user.
     */
    public function artistApplications()
    {
        return $this->hasMany(ArtistApplication::class, 'user_id', 'user_id');
    }
    
    /**
     * Get the artist information associated with the user.
     */
    public function artist()
    {
        return $this->hasOne(Artist::class, 'user_id', 'user_id');
    }

    /**
     * Get track reports submitted by the user.
     */
    public function trackReports()
    {
        return $this->hasMany(TrackReport::class, 'user_id', 'user_id');
    }

    /**
     * Đổi tên thuộc tính để truy cập.
     *
     * @var array
     */
    protected $appends = ['id'];
    
    /**
     * Lấy ID người dùng.
     * Đảm bảo tương thích với cả hai cách truy cập id và user_id
     *
     * @return string
     */
    public function getIdAttribute()
    {
        return $this->user_id;
    }
}
