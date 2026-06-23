<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Admin extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $table = 'admin';
    protected $primaryKey = 'admin_id';
    public $incrementing = false;
    protected $keyType = 'string';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'admin_id',
        'username',
        'email',
        'password_hash',
        'display_name',
        'date_of_birth',
        'country',
        'profile_image_url',
        'role',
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
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'date_of_birth' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    /**
     * Get the password attribute.
     */
    public function getAuthPassword()
    {
        return $this->password_hash;
    }

    /**
     * Relationship với audit logs
     */
    public function auditLogs()
    {
        return $this->hasMany(AdminAuditLog::class, 'admin_id', 'admin_id');
    }

    /**
     * Relationship với track reports đã resolve
     */
    public function resolvedReports()
    {
        return $this->hasMany(TrackReport::class, 'resolved_by', 'admin_id');
    }

    /**
     * Relationship với track violations đã tạo
     */
    public function trackViolations()
    {
        return $this->hasMany(TrackViolation::class, 'actioned_by', 'admin_id');
    }

    /**
     * Relationship với track restorations đã thực hiện
     */
    public function trackRestorations()
    {
        return $this->hasMany(TrackRestorationHistory::class, 'restored_by', 'admin_id');
    }
} 