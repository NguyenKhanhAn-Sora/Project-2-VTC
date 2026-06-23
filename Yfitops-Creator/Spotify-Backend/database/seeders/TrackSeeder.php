<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Track;
use Illuminate\Support\Str;

class TrackSeeder extends Seeder
{
    public function run()
    {
        // Delete existing tracks
        Track::truncate();
        
        // Add some sample tracks
        $tracks = [
            [
                'title' => 'Beautiful Day',
                'artist_name' => 'Acoustic Band',
                'duration' => 240,
                'audio_url' => '/songs/sample1.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Beautiful+Day',
                'explicit' => false,
            ],
            [
                'title' => 'Summer Nights',
                'artist_name' => 'Electronic Group',
                'duration' => 195,
                'audio_url' => '/songs/sample2.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Summer+Nights',
                'explicit' => false,
            ],
            [
                'title' => 'Rock This Town',
                'artist_name' => 'Rock Band',
                'duration' => 267,
                'audio_url' => '/songs/sample3.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Rock+This+Town',
                'explicit' => false,
            ],
            [
                'title' => 'Jazz Cafe',
                'artist_name' => 'Jazz Ensemble',
                'duration' => 310,
                'audio_url' => '/songs/sample4.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Jazz+Cafe',
                'explicit' => false,
            ],
            [
                'title' => 'Hip Hop Beat',
                'artist_name' => 'Urban Artists',
                'duration' => 225,
                'audio_url' => '/songs/sample5.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Hip+Hop+Beat',
                'explicit' => true,
            ],
            [
                'title' => 'Classical Symphony',
                'artist_name' => 'Symphony Orchestra',
                'duration' => 425,
                'audio_url' => '/songs/sample6.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Classical+Symphony',
                'explicit' => false,
            ],
            [
                'title' => 'Country Roads',
                'artist_name' => 'Country Singers',
                'duration' => 280,
                'audio_url' => '/songs/sample7.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Country+Roads',
                'explicit' => false,
            ],
            [
                'title' => 'Blues Night',
                'artist_name' => 'Blues Brothers',
                'duration' => 290,
                'audio_url' => '/songs/sample8.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Blues+Night',
                'explicit' => false,
            ],
            [
                'title' => 'Reggae Sunshine',
                'artist_name' => 'Island Vibes',
                'duration' => 255,
                'audio_url' => '/songs/sample9.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Reggae+Sunshine',
                'explicit' => false,
            ],
            [
                'title' => 'Pop Sensation',
                'artist_name' => 'Pop Stars',
                'duration' => 210,
                'audio_url' => '/songs/sample10.mp3',
                'trackimage_url' => 'https://via.placeholder.com/300x300?text=Pop+Sensation',
                'explicit' => false,
            ],
        ];
        
        foreach ($tracks as $trackData) {
            Track::create([
                'track_id' => Str::uuid(),
                'title' => $trackData['title'],
                'artist_name' => $trackData['artist_name'],
                'duration' => $trackData['duration'],
                'audio_url' => $trackData['audio_url'],
                'trackimage_url' => $trackData['trackimage_url'],
                'explicit' => $trackData['explicit'],
            ]);
        }
    }
}
