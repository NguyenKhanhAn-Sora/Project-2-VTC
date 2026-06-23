<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class PodcastSeeder extends Seeder
{
    public function run()
    {
        // Create 3 creators
        $creators = [
            [
                'creator_id' => Str::uuid(),
                'creator_name' => 'Tech Insights',
                'description' => 'Exploring the latest in technology and digital trends',
                'creator_avata_url' => 'https://via.placeholder.com/300',
                'publisher_name' => 'Digital Media Group',
                'language' => 'en',
                'creator_category' => 'Technology',
                'explicit' => false
            ],
            [
                'creator_id' => Str::uuid(),
                'creator_name' => 'Health & Wellness Today',
                'description' => 'Tips and insights for a healthy lifestyle',
                'creator_avata_url' => 'https://via.placeholder.com/300',
                'publisher_name' => 'Wellness Media',
                'language' => 'en',
                'creator_category' => 'Health',
                'explicit' => false
            ],
            [
                'creator_id' => Str::uuid(),
                'creator_name' => 'Business Strategies',
                'description' => 'Interviews with top business leaders and entrepreneurs',
                'creator_avata_url' => 'https://via.placeholder.com/300',
                'publisher_name' => 'Business Network',
                'language' => 'en',
                'creator_category' => 'Business',
                'explicit' => false
            ]
        ];

        foreach ($creators as $creator) {
            DB::table('creator')->insert($creator);
        }

        // Create 2-3 podcasts for each creator
        $podcasts = [
            // Tech Insights podcasts
            [
                'podcast_id' => Str::uuid(),
                'creator_id' => $creators[0]['creator_id'],
                'title' => 'AI Revolution in 2025',
                'podcast_image_url' => 'https://via.placeholder.com/500',
                'publisher_name' => 'Digital Media Group',
                'description' => 'Exploring how AI is transforming industries and our daily lives in 2025',
                'duration' => 1865, // 31:05
                'release_date' => '2025-05-14',
                'audio_url' => 'https://sample-audio.com/podcast1.mp3',
                'explicit' => false
            ],
            [
                'podcast_id' => Str::uuid(),
                'creator_id' => $creators[0]['creator_id'],
                'title' => 'Future of Web Development',
                'podcast_image_url' => 'https://via.placeholder.com/500',
                'publisher_name' => 'Digital Media Group',
                'description' => 'Discussing emerging trends and technologies in web development',
                'duration' => 2445, // 40:45
                'release_date' => '2025-05-10',
                'audio_url' => 'https://sample-audio.com/podcast2.mp3',
                'explicit' => false
            ],
            
            // Health & Wellness Today podcasts
            [
                'podcast_id' => Str::uuid(),
                'creator_id' => $creators[1]['creator_id'],
                'title' => 'Nutrition Myths Debunked',
                'podcast_image_url' => 'https://via.placeholder.com/500',
                'publisher_name' => 'Wellness Media',
                'description' => 'Separating fact from fiction in nutrition and diet advice',
                'duration' => 1746, // 29:06
                'release_date' => '2025-05-12',
                'audio_url' => 'https://sample-audio.com/podcast3.mp3',
                'explicit' => false
            ],
            [
                'podcast_id' => Str::uuid(),
                'creator_id' => $creators[1]['creator_id'],
                'title' => 'Mental Health in the Digital Age',
                'podcast_image_url' => 'https://via.placeholder.com/500',
                'publisher_name' => 'Wellness Media',
                'description' => 'How to maintain mental wellbeing in an always-connected world',
                'duration' => 3120, // 52:00
                'release_date' => '2025-05-05',
                'audio_url' => 'https://sample-audio.com/podcast4.mp3',
                'explicit' => false
            ],
            
            // Business Strategies podcasts
            [
                'podcast_id' => Str::uuid(),
                'creator_id' => $creators[2]['creator_id'],
                'title' => 'Startup Success Stories',
                'podcast_image_url' => 'https://via.placeholder.com/500',
                'publisher_name' => 'Business Network',
                'description' => 'Interviews with founders about their journey from idea to successful company',
                'duration' => 2730, // 45:30
                'release_date' => '2025-05-13',
                'audio_url' => 'https://sample-audio.com/podcast5.mp3',
                'explicit' => false
            ],
            [
                'podcast_id' => Str::uuid(),
                'creator_id' => $creators[2]['creator_id'],
                'title' => 'Remote Work Strategies',
                'podcast_image_url' => 'https://via.placeholder.com/500',
                'publisher_name' => 'Business Network',
                'description' => 'Best practices for managing remote teams and maintaining productivity',
                'duration' => 2520, // 42:00
                'release_date' => '2025-05-08',
                'audio_url' => 'https://sample-audio.com/podcast6.mp3',
                'explicit' => false
            ]
        ];

        foreach ($podcasts as $podcast) {
            DB::table('podcast')->insert($podcast);
        }
    }
}
