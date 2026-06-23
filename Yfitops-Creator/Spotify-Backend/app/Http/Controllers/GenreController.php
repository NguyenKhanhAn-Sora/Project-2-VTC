<?php

namespace App\Http\Controllers;

use App\Models\Genre;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class GenreController extends Controller
{
    /**
     * Get all genres
     */
    public function index()
    {
        try {
            $genres = Genre::all();
            
            return response()->json([
                'success' => true,
                'data' => $genres
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching all genres:', [
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch genres'
            ], 500);
        }
    }

    /**
     * Get random genres for navigation (6 genres)
     */
    public function getRandomForNav()
    {
        try {
            $genres = Genre::inRandomOrder()
                ->limit(6)
                ->get();
            
            return response()->json([
                'success' => true,
                'data' => $genres
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching random genres for nav:', [
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch random genres'
            ], 500);
        }
    }

    /**
     * Get genres by type (track or podcast)
     */
    public function getByType($type)
    {
        try {
            if (!in_array($type, ['track', 'podcast'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Invalid type. Must be track or podcast'
                ], 400);
            }

            $genres = Genre::where('type', $type)->get();
            
            return response()->json([
                'success' => true,
                'data' => $genres
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching genres by type:', [
                'type' => $type,
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch genres by type'
            ], 500);
        }
    }

    /**
     * Get genre by ID
     */
    public function show($genreId)
    {
        try {
            $genre = Genre::where('genre_id', $genreId)->first();
            
            if (!$genre) {
                return response()->json([
                    'success' => false,
                    'message' => 'Genre not found'
                ], 404);
            }
            
            return response()->json([
                'success' => true,
                'data' => $genre
            ]);
        } catch (\Exception $e) {
            Log::error('Error fetching genre by ID:', [
                'genre_id' => $genreId,
                'error' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch genre'
            ], 500);
        }
    }
}
