<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use App\Models\User;
use App\Models\Artist;
use App\Models\Track;
use App\Models\TrackSubmission;
use App\Models\ArtistApplication;
use Laravel\Sanctum\Sanctum;
use Illuminate\Support\Str;

class TrackUploadTest extends TestCase
{
    use RefreshDatabase, WithFaker;

    /**
     * Thiết lập môi trường test
     */
    protected function setUp(): void
    {
        parent::setUp();
        
        // Fake storage để tránh upload file thật
        Storage::fake('s3');
        Storage::fake('local');
    }

    /**
     * TM_001: Test upload track thành công với artist đã approved
     */
    public function test_upload_track_success_with_approved_artist()
    {
        // Arrange - Chuẩn bị dữ liệu test
        $user = $this->createArtistUser();
        $artist = $this->createArtist($user);
        $this->createApprovedArtistApplication($user, $artist);
        
        Sanctum::actingAs($user);

        $uploadData = [
            'title' => 'Test Song Title',
            'duration' => 180,
            'explicit' => false,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000)
        ];

        // Act - Thực hiện action
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert - Kiểm tra kết quả
        $response->assertStatus(200)
                ->assertJsonStructure([
                    'status',
                    'message',
                    'submission' => [
                        'submission_id',
                        'title',
                        'duration',
                        'artist_name',
                        'status'
                    ]
                ]);

        $this->assertDatabaseHas('track_submissions', [
            'title' => 'Test Song Title',
            'duration' => 180,
            'explicit' => false,
            'artist_id' => $artist->artist_id,
            'submitted_by' => $user->user_id,
            'status' => 'pending'
        ]);
    }

    /**
     * TM_002: Test upload track thất bại khi không có quyền artist
     */
    public function test_upload_track_fails_without_artist_permission()
    {
        // Arrange
        $user = User::factory()->create([
            'user_id' => Str::uuid(),
            'display_name' => 'Regular User',
            'email' => 'user@example.com',
            'password_hash' => bcrypt('password'),
            'role' => 'user' // Không phải artist
        ]);

        Sanctum::actingAs($user);

        $uploadData = [
            'title' => 'Test Song',
            'duration' => 180,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000)
        ];

        // Act
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(403)
                ->assertJson([
                    'status' => 'error',
                    'message' => 'Bạn cần có quyền nghệ sĩ để tải lên bài hát'
                ]);
    }

    /**
     * TM_003: Test upload track thất bại khi chưa đăng nhập
     */
    public function test_upload_track_fails_without_authentication()
    {
        // Arrange
        $uploadData = [
            'title' => 'Test Song',
            'duration' => 180,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000)
        ];

        // Act - Không authenticate
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(401)
                ->assertJson([
                    'message' => 'Unauthenticated.'
                ]);
    }

    /**
     * TM_004: Test upload track thất bại khi thiếu title
     */
    public function test_upload_track_fails_without_title()
    {
        // Arrange
        $user = $this->createArtistUser();
        Sanctum::actingAs($user);

        $uploadData = [
            'duration' => 180,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000)
            // Không có title
        ];

        // Act
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(400)
                ->assertJson([
                    'status' => 'error',
                    'message' => 'Vui lòng nhập tiêu đề bài hát'
                ]);
    }

    /**
     * TM_005: Test auto-create artist nếu chưa có
     */
    public function test_upload_track_auto_creates_artist()
    {
        // Arrange
        $user = $this->createArtistUser();
        // Không tạo artist trước
        
        Sanctum::actingAs($user);

        $uploadData = [
            'title' => 'Auto Artist Song',
            'duration' => 180,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000)
        ];

        // Act
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(200);
        
        // Kiểm tra artist đã được tạo tự động
        $this->assertDatabaseHas('artists', [
            'user_id' => $user->user_id,
            'verified' => true
        ]);

        $this->assertDatabaseHas('track_submissions', [
            'title' => 'Auto Artist Song',
            'submitted_by' => $user->user_id
        ]);
    }

    /**
     * TM_006: Test upload track với featured artists
     */
    public function test_upload_track_with_featured_artists()
    {
        // Arrange
        $user = $this->createArtistUser();
        $mainArtist = $this->createArtist($user);
        $featuredArtist = Artist::create([
            'artist_id' => Str::uuid(),
            'name' => 'Featured Artist',
            'verified' => true
        ]);
        
        Sanctum::actingAs($user);

        $uploadData = [
            'title' => 'Song With Featured Artist',
            'duration' => 180,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000),
            'featured_artists' => [
                [
                    'artist_id' => $featuredArtist->artist_id,
                    'role' => 'featured'
                ]
            ]
        ];

        // Act
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(200);

        $submission = TrackSubmission::where('title', 'Song With Featured Artist')->first();
        $this->assertNotNull($submission);
        $this->assertArrayHasKey('featured_artists', $submission->metadata);
    }

    /**
     * TM_007: Test upload track với genres
     */
    public function test_upload_track_with_genres()
    {
        // Arrange
        $user = $this->createArtistUser();
        $artist = $this->createArtist($user);
        
        Sanctum::actingAs($user);

        $uploadData = [
            'title' => 'Song With Genres',
            'duration' => 180,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000),
            'genres' => ['Pop', 'Rock', 'Electronic']
        ];

        // Act
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(200);

        $submission = TrackSubmission::where('title', 'Song With Genres')->first();
        $this->assertNotNull($submission);
        $this->assertArrayHasKey('genres', $submission->metadata);
        $this->assertCount(3, $submission->metadata['genres']);
    }

    /**
     * TM_008: Test upload track với track image
     */
    public function test_upload_track_with_image()
    {
        // Arrange
        $user = $this->createArtistUser();
        $artist = $this->createArtist($user);
        
        Sanctum::actingAs($user);

        $uploadData = [
            'title' => 'Song With Image',
            'duration' => 180,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000),
            'trackimage' => UploadedFile::fake()->create('track-image.jpg', 1000) // Fake file, không phải image thật
        ];

        // Act
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(200);
        $response->assertJsonPath('submission.trackimage_url', function($url) {
            return !is_null($url);
        });
    }

    /**
     * TM_009: Test upload track với explicit content
     */
    public function test_upload_track_with_explicit_content()
    {
        // Arrange
        $user = $this->createArtistUser();
        $artist = $this->createArtist($user);
        
        Sanctum::actingAs($user);

        $uploadData = [
            'title' => 'Explicit Song',
            'duration' => 180,
            'explicit' => true,
            'file' => UploadedFile::fake()->create('test-song.mp3', 5000)
        ];

        // Act
        $response = $this->postJson('/api/upload-song', $uploadData);

        // Assert
        $response->assertStatus(200);
        
        $this->assertDatabaseHas('track_submissions', [
            'title' => 'Explicit Song',
            'explicit' => true
        ]);
    }

    // Helper Methods

    /**
     * Tạo user với role artist
     */
    private function createArtistUser($attributes = [])
    {
        return User::factory()->create(array_merge([
            'user_id' => Str::uuid(),
            'display_name' => 'Test Artist',
            'email' => 'artist@example.com',
            'password_hash' => bcrypt('password'),
            'role' => 'artist',
            'account_type' => 'free'
        ], $attributes));
    }

    /**
     * Tạo artist record
     */
    private function createArtist($user, $attributes = [])
    {
        return Artist::create(array_merge([
            'artist_id' => Str::uuid(),
            'name' => $user->display_name ?: 'Test Artist',
            'verified' => true,
            'user_id' => $user->user_id
        ], $attributes));
    }

    /**
     * Tạo artist application đã approved
     */
    private function createApprovedArtistApplication($user, $artist)
    {
        return ArtistApplication::create([
            'application_id' => Str::uuid(),
            'user_id' => $user->user_id,
            'stage_name' => 'Test Artist',
            'full_name' => 'Test Artist Full Name',
            'genre' => 'Pop',
            'email' => $user->email,
            'phone' => '1234567890',
            'demoaudio_url' => 'https://test.com/demo.mp3',
            'status' => 'approved',
            'artist_id' => $artist->artist_id,
            'reviewed_at' => now(),
        ]);
    }
} 