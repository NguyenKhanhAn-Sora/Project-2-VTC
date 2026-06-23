<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Artist;
use App\Models\Track;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SongSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Tạo một số nghệ sĩ
        $artists = [
            [
                'name' => 'Taylor Swift',
                'profile_image_url' => 'https://i.scdn.co/image/ab6761610000e5eb5a00969a4698c3132a15fbb0',
                'verified' => true
            ],
            [
                'name' => 'Ed Sheeran',
                'profile_image_url' => 'https://i.scdn.co/image/ab6761610000e5eb3bcef85e105dfc42399ef0ba',
                'verified' => true
            ],
            [
                'name' => 'Adele',
                'profile_image_url' => 'https://i.scdn.co/image/ab6761610000e5eb7e0420d918ef1a79af1787f9',
                'verified' => true
            ],
            [
                'name' => 'Drake',
                'profile_image_url' => 'https://i.scdn.co/image/ab6761610000e5eb4293385d324db8558179afd9',
                'verified' => true
            ],
            [
                'name' => 'The Weeknd',
                'profile_image_url' => 'https://i.scdn.co/image/ab6761610000e5eb2f71b65ef483ed75327c6d07',
                'verified' => true
            ]
        ];
        
        $artistIds = [];
        
        foreach ($artists as $artistData) {
            $artist = Artist::create([
                'name' => $artistData['name'],
                'profile_image_url' => $artistData['profile_image_url'],
                'verified' => $artistData['verified'],
            ]);
            
            $artistIds[$artistData['name']] = $artist->artist_id;
        }
        
        // Tạo một số bài hát
        $songs = [
            [
                'title' => 'Anti-Hero',
                'artist' => 'Taylor Swift',
                'duration' => 200000,
                'explicit' => false
            ],
            [
                'title' => 'Cruel Summer',
                'artist' => 'Taylor Swift',
                'duration' => 178000,
                'explicit' => false
            ],
            [
                'title' => 'Shape of You',
                'artist' => 'Ed Sheeran',
                'duration' => 233000,
                'explicit' => false
            ],
            [
                'title' => 'Perfect',
                'artist' => 'Ed Sheeran',
                'duration' => 263000,
                'explicit' => false
            ],
            [
                'title' => 'Hello',
                'artist' => 'Adele',
                'duration' => 295000,
                'explicit' => false
            ],
            [
                'title' => 'Rolling in the Deep',
                'artist' => 'Adele',
                'duration' => 228000,
                'explicit' => false
            ],
            [
                'title' => 'God\'s Plan',
                'artist' => 'Drake',
                'duration' => 198000,
                'explicit' => true
            ],
            [
                'title' => 'Hotline Bling',
                'artist' => 'Drake',
                'duration' => 267000,
                'explicit' => true
            ],
            [
                'title' => 'Blinding Lights',
                'artist' => 'The Weeknd',
                'duration' => 200000,
                'explicit' => false
            ],
            [
                'title' => 'Starboy',
                'artist' => 'The Weeknd',
                'duration' => 230000,
                'explicit' => true
            ]
        ];
        
        foreach ($songs as $index => $songData) {
            // Tạo unique audio URL
            $fileExtension = 'mp3';
            $fileName = Str::uuid() . '.' . $fileExtension;
            $audioUrl = '/songs/' . $fileName;
            
            // Tạo ISRC tự động
            $currentYear = date('y'); // 2 số cuối của năm hiện tại
            $randomDigits = mt_rand(10000, 99999); // 5 chữ số ngẫu nhiên
            $isrc = "VN-SPT-{$currentYear}-{$randomDigits}";
            
            // Tạo track mới
            $track = Track::create([
                'title' => $songData['title'],
                'audio_url' => $audioUrl,
                'duration' => $songData['duration'],
                'isrc' => $isrc,
                'explicit' => $songData['explicit'],
            ]);
            
            // Liên kết track với artist
            DB::table('artist_tracks')->insert([
                'artist_id' => $artistIds[$songData['artist']],
                'track_id' => $track->track_id,
                'role' => 'primary'
            ]);
        }
    }
}
