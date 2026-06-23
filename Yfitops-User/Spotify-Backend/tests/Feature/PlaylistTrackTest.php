<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Tests\TestCase;
use App\Models\User;
use App\Models\Playlist;
use App\Models\PlaylistContent;
use App\Models\Track;
use Laravel\Sanctum\Sanctum;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Config;

class PlaylistTrackTest extends TestCase
{
    use WithFaker;

    protected $user;
    protected $playlist;
    protected $track;
    protected $otherUser;

    protected function setUp(): void
    {
        parent::setUp();
        
        // Thay đổi kết nối database sang memory để tránh ảnh hưởng đến database chính
        Config::set('database.default', 'sqlite');
        Config::set('database.connections.sqlite.database', ':memory:');
        
        // Tạo database schema
        $this->artisan('migrate:fresh');
        
        // Tạo user để test
        $this->user = User::factory()->create([
            'user_id' => Str::uuid(),
            'email' => 'test@example.com',
            'display_name' => 'Test User',
            'role' => 'user'
        ]);

        // Tạo user khác để test unauthorized access
        $this->otherUser = User::factory()->create([
            'user_id' => Str::uuid(),
            'email' => 'other@example.com',
            'display_name' => 'Other User',
            'role' => 'user'
        ]);

        // Tạo playlist cho user
        $this->playlist = Playlist::create([
            'playlist_id' => Str::uuid(),
            'title' => 'Test Playlist',
            'description' => 'Test playlist description',
            'user_id' => $this->user->user_id,
            'is_public' => true,
            'favorite' => false,
            'content_type' => 'track',
            'playlist_image_url' => 'https://example.com/image.jpg'
        ]);

        // Tạo track để test
        $this->track = Track::create([
            'track_id' => Str::uuid(),
            'title' => 'Test Track',
            'duration' => 180,
            'audio_url' => 'https://example.com/audio.mp3',
            'trackimage_url' => 'https://example.com/track_image.jpg',
            'explicit' => false,
            'isrc' => 'TEST123456789'
        ]);
    }    /**
     * Test thành công khi thêm track vào playlist
     */
    public function test_add_track_to_playlist_successfully(): void
    {
        // Arrange
        Sanctum::actingAs($this->user);
        $startTime = microtime(true);

        $requestData = [
            'content_id' => $this->track->track_id,
            'content_type' => 'track'
        ];

        // Act
        $response = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", $requestData);
        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000; // Convert to milliseconds

        // Assert
        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'message' => 'Item added to playlist successfully'
        ]);

        // Kiểm tra response structure
        $responseData = $response->json();
        $this->assertArrayHasKey('playlistContent', $responseData);
        $this->assertIsArray($responseData['playlistContent']);

        // Kiểm tra database
        $this->assertDatabaseHas('playlist_content', [
            'playlist_id' => $this->playlist->playlist_id,
            'content_id' => $this->track->track_id,
            'content_type' => 'track',
            'position' => 1
        ]);

        // Kiểm tra execution time (should be less than 1000ms)
        $this->assertLessThan(1000, $executionTime, "Execution time should be less than 1000ms, actual: {$executionTime}ms");

        // Snapshot test - kiểm tra cấu trúc response
        $expectedStructure = [
            'success' => 'boolean',
            'message' => 'string',
            'playlistContent' => [
                'id' => 'string',
                'playlist_id' => 'string',
                'content_id' => 'string',
                'content_type' => 'string',
                'position' => 'integer'
            ]
        ];

        $this->assertResponseStructure($expectedStructure, $responseData);

        // Log thông tin test
        $this->logTestResult('ADD_TRACK_SUCCESS', true, $executionTime, $responseData);
    }    /**
     * Test thất bại khi playlist không tồn tại
     */
    public function test_add_track_to_nonexistent_playlist_fails(): void
    {
        // Arrange
        Sanctum::actingAs($this->user);
        $nonExistentPlaylistId = Str::uuid();
        $startTime = microtime(true);

        $requestData = [
            'content_id' => $this->track->track_id,
            'content_type' => 'track'
        ];

        // Act
        $response = $this->postJson("/api/playlists/{$nonExistentPlaylistId}/add", $requestData);
        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000;

        // Assert
        $response->assertStatus(404);
        $response->assertJson([
            'success' => false,
            'message' => 'Playlist not found'
        ]);

        // Kiểm tra không có record nào được tạo trong database
        $this->assertDatabaseMissing('playlist_content', [
            'playlist_id' => $nonExistentPlaylistId,
            'content_id' => $this->track->track_id
        ]);

        $this->logTestResult('ADD_TRACK_PLAYLIST_NOT_FOUND', false, $executionTime, $response->json());
    }    /**
     * Test thất bại khi user không có quyền modify playlist
     */
    public function test_add_track_to_playlist_unauthorized_fails(): void
    {
        // Arrange
        Sanctum::actingAs($this->otherUser);// User khác không sở hữu playlist
        $startTime = microtime(true);

        $requestData = [
            'content_id' => $this->track->track_id,
            'content_type' => 'track'
        ];

        // Act
        $response = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", $requestData);
        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000;

        // Assert
        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
            'message' => 'You do not have permission to modify this playlist'
        ]);

        // Kiểm tra không có record nào được tạo trong database
        $this->assertDatabaseMissing('playlist_content', [
            'playlist_id' => $this->playlist->playlist_id,
            'content_id' => $this->track->track_id
        ]);

        $this->logTestResult('ADD_TRACK_UNAUTHORIZED', false, $executionTime, $response->json());
    }    /**
     * Test thất bại khi content_type không khớp với playlist type
     */
    public function test_add_podcast_to_track_playlist_fails(): void
    {
        // Arrange
        Sanctum::actingAs($this->user);
        $startTime = microtime(true);

        $requestData = [
            'content_id' => $this->track->track_id,
            'content_type' => 'podcast' // Playlist là track type nhưng content_type là podcast
        ];

        // Act
        $response = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", $requestData);
        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000;

        // Assert
        $response->assertStatus(400);
        $response->assertJson([
            'success' => false,
            'message' => 'You cannot add podcast to a track playlist'
        ]);

        $this->logTestResult('ADD_TRACK_CONTENT_TYPE_MISMATCH', false, $executionTime, $response->json());
    }    /**
     * Test thất bại khi track đã tồn tại trong playlist
     */
    public function test_add_duplicate_track_to_playlist_fails(): void
    {
        // Arrange
        Sanctum::actingAs($this->user);
        
        // Thêm track vào playlist trước
        PlaylistContent::create([
            'id' => Str::uuid(),
            'playlist_id' => $this->playlist->playlist_id,
            'content_id' => $this->track->track_id,
            'content_type' => 'track',
            'position' => 1
        ]);

        $startTime = microtime(true);

        $requestData = [
            'content_id' => $this->track->track_id,
            'content_type' => 'track'
        ];

        // Act
        $response = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", $requestData);
        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000;

        // Assert
        $response->assertStatus(400);
        $response->assertJson([
            'success' => false,
            'message' => 'This item is already in the playlist'
        ]);

        // Kiểm tra chỉ có 1 record trong database (không bị duplicate)
        $count = PlaylistContent::where('playlist_id', $this->playlist->playlist_id)
            ->where('content_id', $this->track->track_id)
            ->count();
        
        $this->assertEquals(1, $count);

        $this->logTestResult('ADD_TRACK_DUPLICATE', false, $executionTime, $response->json());
    }    /**
     * Test validation fails với dữ liệu không hợp lệ
     */
    public function test_add_track_with_invalid_data_fails(): void
    {
        // Arrange
        Sanctum::actingAs($this->user);
        $startTime = microtime(true);

        $requestData = [
            'content_id' => '', // Empty content_id
            'content_type' => 'invalid_type' // Invalid content_type
        ];

        // Act
        $response = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", $requestData);
        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000;

        // Assert
        $response->assertStatus(422); // Validation error
        $response->assertJsonValidationErrors(['content_id', 'content_type']);

        $this->logTestResult('ADD_TRACK_VALIDATION_FAIL', false, $executionTime, $response->json());
    }    /**
     * Test thêm nhiều tracks với position tăng dần
     */
    public function test_add_multiple_tracks_with_correct_positions(): void
    {
        // Arrange
        Sanctum::actingAs($this->user);
        
        // Tạo thêm tracks
        $track2 = Track::create([
            'track_id' => Str::uuid(),
            'title' => 'Test Track 2',
            'duration' => 200,
            'audio_url' => 'https://example.com/audio2.mp3',
            'trackimage_url' => 'https://example.com/track_image2.jpg',
            'explicit' => false,
            'isrc' => 'TEST123456790'
        ]);

        $track3 = Track::create([
            'track_id' => Str::uuid(),
            'title' => 'Test Track 3',
            'duration' => 220,
            'audio_url' => 'https://example.com/audio3.mp3',
            'trackimage_url' => 'https://example.com/track_image3.jpg',
            'explicit' => false,
            'isrc' => 'TEST123456791'
        ]);

        $startTime = microtime(true);

        // Act - Thêm 3 tracks
        $response1 = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", [
            'content_id' => $this->track->track_id,
            'content_type' => 'track'
        ]);

        $response2 = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", [
            'content_id' => $track2->track_id,
            'content_type' => 'track'
        ]);

        $response3 = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", [
            'content_id' => $track3->track_id,
            'content_type' => 'track'
        ]);

        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000;

        // Assert
        $response1->assertStatus(200);
        $response2->assertStatus(200);
        $response3->assertStatus(200);

        // Kiểm tra positions
        $playlistContents = PlaylistContent::where('playlist_id', $this->playlist->playlist_id)
            ->orderBy('position')
            ->get();

        $this->assertCount(3, $playlistContents);
        $this->assertEquals(1, $playlistContents[0]->position);
        $this->assertEquals(2, $playlistContents[1]->position);
        $this->assertEquals(3, $playlistContents[2]->position);

        $this->logTestResult('ADD_MULTIPLE_TRACKS', true, $executionTime, [
            'tracks_added' => 3,
            'positions' => $playlistContents->pluck('position')->toArray()
        ]);
    }    /**
     * Test performance với large dataset
     */
    public function test_add_track_performance_with_large_playlist(): void
    {
        // Arrange
        Sanctum::actingAs($this->user);
        
        // Tạo 100 tracks trong playlist để test performance
        for ($i = 1; $i <= 100; $i++) {
            PlaylistContent::create([
                'id' => Str::uuid(),
                'playlist_id' => $this->playlist->playlist_id,
                'content_id' => Str::uuid(),
                'content_type' => 'track',
                'position' => $i
            ]);
        }

        $newTrack = Track::create([
            'track_id' => Str::uuid(),
            'title' => 'Performance Test Track',
            'duration' => 180,
            'audio_url' => 'https://example.com/perf_audio.mp3',
            'trackimage_url' => 'https://example.com/perf_image.jpg',
            'explicit' => false,
            'isrc' => 'PERF123456789'
        ]);

        $startTime = microtime(true);

        // Act
        $response = $this->postJson("/api/playlists/{$this->playlist->playlist_id}/add", [
            'content_id' => $newTrack->track_id,
            'content_type' => 'track'
        ]);

        $endTime = microtime(true);
        $executionTime = ($endTime - $startTime) * 1000;

        // Assert
        $response->assertStatus(200);
        
        // Performance should be good even with large playlist
        $this->assertLessThan(2000, $executionTime, "Performance test failed. Execution time: {$executionTime}ms");

        // Kiểm tra position được set đúng (should be 101)
        $playlistContent = PlaylistContent::where('playlist_id', $this->playlist->playlist_id)
            ->where('content_id', $newTrack->track_id)
            ->first();
        
        $this->assertEquals(101, $playlistContent->position);

        $this->logTestResult('ADD_TRACK_PERFORMANCE', true, $executionTime, [
            'existing_tracks' => 100,
            'new_position' => $playlistContent->position
        ]);
    }

    /**
     * Helper method để kiểm tra cấu trúc response
     */
    private function assertResponseStructure($expected, $actual, $path = '')
    {
        foreach ($expected as $key => $type) {
            $currentPath = $path ? "{$path}.{$key}" : $key;
            
            $this->assertArrayHasKey($key, $actual, "Missing key: {$currentPath}");
            
            if (is_array($type)) {
                $this->assertIsArray($actual[$key], "Expected array at: {$currentPath}");
                $this->assertResponseStructure($type, $actual[$key], $currentPath);
            } else {
                switch ($type) {
                    case 'string':
                        $this->assertIsString($actual[$key], "Expected string at: {$currentPath}");
                        break;
                    case 'integer':
                        $this->assertIsInt($actual[$key], "Expected integer at: {$currentPath}");
                        break;
                    case 'boolean':
                        $this->assertIsBool($actual[$key], "Expected boolean at: {$currentPath}");
                        break;
                }
            }
        }
    }

    /**
     * Helper method để log kết quả test
     */
    private function logTestResult($testName, $success, $executionTime, $data)
    {
        $logData = [
            'test_name' => $testName,
            'success' => $success,
            'execution_time_ms' => round($executionTime, 2),
            'timestamp' => now()->toISOString(),
            'response_data' => $data
        ];

        // Log to Laravel log file
        Log::info("PLAYLIST_TRACK_TEST: {$testName}", $logData);

        // Also echo for immediate visibility
        echo "\n--- TEST RESULT ---\n";
        echo "Test: {$testName}\n";
        echo "Success: " . ($success ? 'YES' : 'NO') . "\n";
        echo "Execution Time: " . round($executionTime, 2) . "ms\n";
        echo "Timestamp: " . now()->toISOString() . "\n";
        echo "Data: " . json_encode($data, JSON_PRETTY_PRINT) . "\n";
        echo "--- END RESULT ---\n\n";
    }    /**
     * Test cleanup - chạy sau mỗi test
     */
    protected function tearDown(): void
    {
        // Clear any test data
        $this->artisan('migrate:refresh');
        
        parent::tearDown();
    }
}
