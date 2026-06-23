<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Podcast;
use App\Models\Creator;
use App\Models\Genre;
use Illuminate\Support\Facades\DB;

class PodcastController extends Controller
{
    public function index(Request $request)
    {
        // Get limit from request parameter, default to 50, max 200
        $limit = min((int) $request->get('limit', 50), 200);
        
        $podcasts = Podcast::with(['creator', 'genre'])
            ->published()
            ->take($limit)
            ->get();
        
        // Transform data to match frontend expectations
        $transformedPodcasts = $podcasts->map(function ($podcast) {
            return $this->transformPodcastData($podcast);
        });
        
        return response()->json([
            'status' => 'success',
            'data' => $transformedPodcasts
        ]);
    }
    
    public function show($id)
    {
        $podcast = Podcast::with(['creator', 'genre'])
            ->published()
            ->find($id);
        
        if (!$podcast) {
            return response()->json([
                'status' => 'error',
                'message' => 'Podcast not found'
            ], 404);
        }
        
        // Transform data to match frontend expectations
        $transformedPodcast = $this->transformPodcastData($podcast);
        
        return response()->json([
            'status' => 'success',
            'data' => $transformedPodcast
        ]);
    }
    
    public function byCreator($creatorId)
    {
        $podcasts = Podcast::with(['creator', 'genre'])
            ->published()
            ->where('creator_id', $creatorId)
            ->get();
        
        // Transform data to match frontend expectations
        $transformedPodcasts = $podcasts->map(function ($podcast) {
            return $this->transformPodcastData($podcast);
        });
            
        return response()->json([
            'status' => 'success',
            'data' => $transformedPodcasts
        ]);
    }
    
    public function getLatest()
    {
        $podcasts = Podcast::with(['creator', 'genre'])
            ->published()
            ->orderBy('release_date', 'desc')
            ->take(10)
            ->get();
        
        // Transform data to match frontend expectations
        $transformedPodcasts = $podcasts->map(function ($podcast) {
            return $this->transformPodcastData($podcast);
        });
            
        return response()->json([
            'status' => 'success',
            'data' => $transformedPodcasts
        ]);
    }

    /**
     * Transform podcast data to match frontend expectations
     */
    private function transformPodcastData($podcast)
    {
        return [
            'podcast_id' => $podcast->podcast_id,
            'title' => $podcast->title,
            'description' => $podcast->description,
            'duration' => $podcast->duration,
            'audio_url' => $podcast->audio_url,
            'podcast_image_url' => $podcast->podcast_image_url,
            'publisher_name' => $podcast->publisher_name,
            'explicit' => $podcast->explicit,
            'release_date' => $podcast->release_date,
            'creator_id' => $podcast->creator_id,
            'status' => $podcast->status,
            
            // Creator information (mapped to frontend expectations)
            'creator_name' => $podcast->creator ? $podcast->creator->creator_name : 'Unknown Creator',
            'creator_avatar' => $podcast->creator ? $podcast->creator->creator_avata_url : null,
            
            // Genre information (mapped to category for frontend)
            'category' => $podcast->genre ? $podcast->genre->name : 'Uncategorized',
            'genre_id' => $podcast->genre_id,
            'genre_name' => $podcast->genre ? $podcast->genre->name : null,
            
            // Additional creator info
            'creator' => $podcast->creator ? [
                'creator_id' => $podcast->creator->creator_id,
                'creator_name' => $podcast->creator->creator_name,
                'creator_avata_url' => $podcast->creator->creator_avata_url,
                'publisher_name' => $podcast->creator->publisher_name,
                'description' => $podcast->creator->description,
                'language' => $podcast->creator->language,
                'creator_category' => $podcast->creator->creator_category,
            ] : null,
            
            // Genre object
            'genre' => $podcast->genre ? [
                'genre_id' => $podcast->genre->genre_id,
                'name' => $podcast->genre->name,
                'type' => $podcast->genre->type,
                'genre_image_url' => $podcast->genre->genre_image_url,
            ] : null,
        ];
    }
}