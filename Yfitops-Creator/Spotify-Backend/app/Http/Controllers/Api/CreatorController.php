<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Creator;
use App\Models\Podcast;
use Illuminate\Support\Facades\DB;

class CreatorController extends Controller
{
    /**
     * Get all creators
     */
    public function index()
    {
        $creators = Creator::all();
        
        return response()->json([
            'status' => 'success',
            'data' => $creators
        ]);
    }
    
    /**
     * Get creator by ID with additional info
     */    public function show($id)
    {
        $creator = Creator::find($id);
        
        if (!$creator) {
            return response()->json([
                'status' => 'error',
                'message' => 'Creator not found'
            ], 404);
        }
        
        // Get podcast count for this creator
        $podcastCount = Podcast::published()->where('creator_id', $id)->count();
        $creator->podcast_count = $podcastCount;
        
        // Get followers count
        $followersCount = DB::table('user_follows_creators')
            ->where('creator_id', $id)
            ->count();
        $creator->followers_count = $followersCount;
        
        return response()->json([
            'status' => 'success',
            'data' => $creator
        ]);
    }
    
    /**
     * Get creator's podcasts with pagination
     */
    public function getPodcasts($creatorId, Request $request)
    {
        $creator = Creator::find($creatorId);
        
        if (!$creator) {
            return response()->json([
                'status' => 'error',
                'message' => 'Creator not found'
            ], 404);
        }
        
        $page = $request->get('page', 1);
        $limit = $request->get('limit', 5);
        $offset = ($page - 1) * $limit;
        
        $podcasts = Podcast::with('creator')
            ->published()
            ->where('creator_id', $creatorId)
            ->orderBy('release_date', 'desc')
            ->skip($offset)
            ->take($limit)
            ->get();
            
        return response()->json([
            'status' => 'success',
            'data' => $podcasts,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => Podcast::published()->where('creator_id', $creatorId)->count()
            ]
        ]);
    }
}
