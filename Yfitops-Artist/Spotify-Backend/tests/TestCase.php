<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    use CreatesApplication;

    /**
     * Set up the test environment
     */
    protected function setUp(): void
    {
        parent::setUp();
        
        // Thiết lập môi trường test cơ bản
        config(['app.env' => 'testing']);
        
        // Thiết lập fake storage cho tất cả test
        if (class_exists('\Illuminate\Support\Facades\Storage')) {
            \Illuminate\Support\Facades\Storage::fake('s3');
            \Illuminate\Support\Facades\Storage::fake('local');
        }
    }

    /**
     * Helper method để tạo test user với role cụ thể
     * 
     * @param string $role
     * @param array $attributes
     * @return \App\Models\User
     */
    protected function createTestUser($role = 'user', $attributes = [])
    {
        return \App\Models\User::factory()->create(array_merge([
            'role' => $role
        ], $attributes));
    }

    /**
     * Helper method để tạo test artist
     * 
     * @param \App\Models\User $user
     * @param array $attributes
     * @return \App\Models\Artist
     */
    protected function createTestArtist($user = null, $attributes = [])
    {
        if (!$user) {
            $user = $this->createTestUser('artist');
        }

        return \App\Models\Artist::create(array_merge([
            'artist_id' => fake()->uuid(),
            'name' => fake()->name(),
            'verified' => true,
            'user_id' => $user->user_id
        ], $attributes));
    }
}
