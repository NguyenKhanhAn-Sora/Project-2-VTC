<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Track;
use App\Models\Podcast;
use App\Models\QueueContent;
use App\Models\UserQueue;
use App\Models\UserPlaybackState;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Exception;
use Carbon\Carbon;

class QueueController extends Controller
{
    /**
     * Get the current queue for a user
     *
     * @param string $userId
     * @return \Illuminate\Http\JsonResponse
     */
    public function getQueue($userId)
    {
        try {
            // Check if user has a queue
            $userQueue = UserQueue::where('user_id', $userId)->first();
            
            if (!$userQueue) {
                // Create a new empty queue for this user
                $userQueue = UserQueue::create([
                    'id' => Str::uuid()->toString(),
                    'user_id' => $userId
                ]);
                
                return response()->json([
                    'status' => 'success',
                    'message' => 'New queue created for user',
                    'data' => []
                ]);
            }

            // Get queue contents with track/podcast data
            // Check if user has shuffle mode enabled
            $playbackState = UserPlaybackState::where('user_id', $userId)->first();
            $isShuffleOn = $playbackState ? $playbackState->shuffle_mode : false;
            
            // Order by shuffle_order if shuffle is on and shuffle_order exists, otherwise by original_order
            $queueQuery = QueueContent::where('queue_id', $userQueue->id);
            
            if ($isShuffleOn) {
                // Order by shuffle_order (nulls last), then by original_order for items without shuffle_order
                $queueItems = $queueQuery->orderByRaw('shuffle_order IS NULL, shuffle_order ASC, original_order ASC')->get();
            } else {
                // Order by original_order when shuffle is off
                $queueItems = $queueQuery->orderBy('original_order', 'asc')->get();
            }
            
            if ($queueItems->isEmpty()) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'Queue is empty',
                    'data' => []
                ]);
            }

            $queue = [];
            
            foreach ($queueItems as $item) {
                // Get the content based on content_type                if ($item->content_type === 'track') {
                    $content = Track::where('is_published', true)->find($item->content_id);
                    
                    if ($content) {
                        // Add queue item information
                        $queueItem = $content->toArray();
                        $queueItem['queue_item_id'] = $item->id;
                        $queueItem['content_type'] = 'track';
                        $queueItem['added_at'] = $item->created_at;
                        
                        // Get artists for this track from artist_tracks and artists tables
                        $artistsData = DB::table('artists')
                            ->select('artists.artist_id', 'artists.name')
                            ->join('artist_tracks', 'artists.artist_id', '=', 'artist_tracks.artist_id')
                            ->where('artist_tracks.track_id', $content->track_id)
                            ->get();
                        
                        // Create artists array for frontend
                        $artists = [];
                        foreach ($artistsData as $artist) {
                            $artists[] = [
                                'id' => $artist->artist_id,
                                'name' => $artist->name
                            ];
                        }
                        
                        $queueItem['artists'] = $artists;
                        
                        // Also add artist_name as a comma-separated list for backward compatibility
                        $artistNames = $artistsData->pluck('name')->toArray();
                        $queueItem['artist_name'] = !empty($artistNames) ? implode(', ', $artistNames) : 'Unknown Artist';
                        
                        $queue[] = $queueItem;
                    }
                else if ($item->content_type === 'podcast') {
                    $content = Podcast::published()->find($item->content_id);
                    
                    if ($content) {
                        // Add queue item information
                        $queueItem = $content->toArray();
                        $queueItem['queue_item_id'] = $item->id;
                        $queueItem['content_type'] = 'podcast';
                        $queueItem['added_at'] = $item->created_at;
                        
                        $queue[] = $queueItem;
                    }
                }
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Queue retrieved successfully',
                'data' => $queue
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to retrieve queue: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add an item to the user's queue
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function addToQueue(Request $request)
    {
        try {
            // Validate request
            $validated = $request->validate([
                'user_id' => 'required|string',
                'content_id' => 'required|string',
                'content_type' => 'required|in:track,podcast'
            ]);
            
            // Check if content exists
            if ($validated['content_type'] === 'track') {
                $content = Track::where('is_published', true)->find($validated['content_id']);
            } else {
                $content = Podcast::published()->find($validated['content_id']);
            }
            
            if (!$content) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Content not found'
                ], 404);
            }
            
            // Get or create user queue
            $userQueue = UserQueue::firstOrCreate(
                ['user_id' => $validated['user_id']],
                ['id' => Str::uuid()->toString()]
            );
            
            // Get the next original_order value
            $nextOrder = QueueContent::where('queue_id', $userQueue->id)
                ->max('original_order') + 1;
            
            if ($nextOrder === null) {
                $nextOrder = 1;
            }
            
            // Queue should allow duplicates - no need to check for existing items
            // Each time a track is added to queue, it should be added regardless of whether it already exists
            
            // Add item to queue
            $queueItem = QueueContent::create([
                'id' => Str::uuid()->toString(),
                'queue_id' => $userQueue->id,
                'content_type' => $validated['content_type'],
                'content_id' => $validated['content_id'],
                'original_order' => $nextOrder,
                'shuffle_order' => null // Will be set when shuffle is activated
            ]);
            
            return response()->json([
                'status' => 'success',
                'message' => 'Item added to queue successfully',
                'data' => [
                    'queue_item_id' => $queueItem->id
                ]
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add item to queue: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add an item to the front of the user's queue (for previous track logic)
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function addToQueueFront(Request $request)
    {
        try {
            // Validate request
            $validated = $request->validate([
                'user_id' => 'required|string',
                'content_id' => 'required|string',
                'content_type' => 'required|in:track,podcast'
            ]);
            
            // Check if content exists
            if ($validated['content_type'] === 'track') {
                $content = Track::where('is_published', true)->find($validated['content_id']);
            } else {
                $content = Podcast::published()->find($validated['content_id']);
            }
            
            if (!$content) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Content not found'
                ], 404);
            }
            
            // Get or create user queue
            $userQueue = UserQueue::firstOrCreate(
                ['user_id' => $validated['user_id']],
                ['id' => Str::uuid()->toString()]
            );
            
            // Get the minimum original_order value and subtract 1 to put at front
            $minOrder = QueueContent::where('queue_id', $userQueue->id)
                ->min('original_order');
            
            $frontOrder = $minOrder ? $minOrder - 1 : 1;
            
            // First, get the earliest timestamp BEFORE removing any existing items
            $earliestItem = QueueContent::where('queue_id', $userQueue->id)
                ->orderBy('created_at', 'asc')
                ->first();
            
            // Calculate the front timestamp - make it significantly earlier to ensure it's at the front
            $frontTimestamp = $earliestItem 
                ? Carbon::parse($earliestItem->created_at)->subMinutes(1)
                : Carbon::now()->subMinutes(1);
            
            // Queue should allow duplicates - add to front regardless of existing items
            // This allows the same track to appear multiple times in queue
            
            // Add item to front of queue with the calculated earlier timestamp
            $queueItem = QueueContent::create([
                'id' => Str::uuid()->toString(),
                'queue_id' => $userQueue->id,
                'content_type' => $validated['content_type'],
                'content_id' => $validated['content_id'],
                'original_order' => $frontOrder,
                'shuffle_order' => null, // Will be set when shuffle is activated
                'created_at' => $frontTimestamp,
            ]);
            
            return response()->json([
                'status' => 'success',
                'message' => 'Item added to front of queue successfully',
                'data' => [
                    'queue_item_id' => $queueItem->id
                ]
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add item to front of queue: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove an item from the queue
     *
     * @param string $id
     * @return \Illuminate\Http\JsonResponse
     */
    public function removeFromQueue($id)
    {
        try {
            $queueItem = QueueContent::find($id);
            
            if (!$queueItem) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Queue item not found'
                ], 404);
            }
            
            $queueItem->delete();
            
            return response()->json([
                'status' => 'success',
                'message' => 'Item removed from queue successfully'
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to remove item from queue: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Clear the user's entire queue
     *
     * @param string $userId
     * @return \Illuminate\Http\JsonResponse
     */
    public function clearQueue($userId)
    {
        try {
            $userQueue = UserQueue::where('user_id', $userId)->first();
            
            if (!$userQueue) {
                return response()->json([
                    'status' => 'success',
                    'message' => 'User has no queue'
                ]);
            }
            
            // Delete all queue content items
            QueueContent::where('queue_id', $userQueue->id)->delete();
            
            return response()->json([
                'status' => 'success',
                'message' => 'Queue cleared successfully'
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to clear queue: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add multiple items to the user's queue (for playlist/album)
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function addMultipleToQueue(Request $request)
    {
        try {
            // Validate request
            $validated = $request->validate([
                'user_id' => 'required|string',
                'content_items' => 'required|array',
                'content_items.*.content_id' => 'required|string',
                'content_items.*.content_type' => 'required|in:track,podcast',
                'source_type' => 'required|in:playlist,album',
                'source_id' => 'required|string',
                'source_title' => 'nullable|string'
            ]);
            
            // Get or create user queue
            $userQueue = UserQueue::firstOrCreate(
                ['user_id' => $validated['user_id']],
                ['id' => Str::uuid()->toString()]
            );
            
            // Get the next original_order value
            $nextOrder = QueueContent::where('queue_id', $userQueue->id)
                ->max('original_order') + 1;
            
            if ($nextOrder === null) {
                $nextOrder = 1;
            }
            
            $addedItems = [];
            $errorItems = [];
            
            DB::beginTransaction();
            
            try {
                foreach ($validated['content_items'] as $index => $item) {
                    // Check if content exists
                    if ($item['content_type'] === 'track') {
                        $content = Track::where('is_published', true)->find($item['content_id']);
                    } else {
                        $content = Podcast::published()->find($item['content_id']);
                    }
                    
                    if (!$content) {
                        $errorItems[] = [
                            'content_id' => $item['content_id'],
                            'content_type' => $item['content_type'],
                            'error' => 'Content not found'
                        ];
                        continue;
                    }
                    
                    // Queue should allow duplicates - add all tracks regardless of whether they already exist
                    // This allows users to add the same track multiple times intentionally
                    
                    // Add item to queue with incremental seconds to ensure proper ordering
                    // Using seconds instead of microseconds for more reliable ordering
                    $timestamp = Carbon::now()->addSeconds($index);
                    
                    $queueItem = QueueContent::create([
                        'id' => Str::uuid()->toString(),
                        'queue_id' => $userQueue->id,
                        'content_type' => $item['content_type'],
                        'content_id' => $item['content_id'],
                        'original_order' => $nextOrder + $index,
                        'shuffle_order' => null, // Will be set when shuffle is activated
                        'created_at' => $timestamp,
                        'updated_at' => $timestamp
                    ]);
                    
                    $addedItems[] = [
                        'queue_item_id' => $queueItem->id,
                        'content_id' => $item['content_id'],
                        'content_type' => $item['content_type'],
                        'title' => $content->title ?? $content->name ?? 'Unknown',
                        'position' => $index + 1
                    ];
                }
                
                DB::commit();
                
                // Prepare response message
                $totalItems = count($validated['content_items']);
                $addedCount = count($addedItems);
                $errorCount = count($errorItems);
                
                $sourceTitle = $validated['source_title'] ?? ucfirst($validated['source_type']);
                
                if ($addedCount === 0) {
                    $message = "No valid items found in \"{$sourceTitle}\" to add to queue";
                } else if ($addedCount === $totalItems) {
                    $message = "Added all {$addedCount} items from \"{$sourceTitle}\" to queue";
                } else {
                    $message = "Added {$addedCount} of {$totalItems} items from \"{$sourceTitle}\" to queue";
                    if ($errorCount > 0) {
                        $message .= " ({$errorCount} errors)";
                    }
                }
                
                return response()->json([
                    'status' => 'success',
                    'message' => $message,
                    'data' => [
                        'source_type' => $validated['source_type'],
                        'source_id' => $validated['source_id'],
                        'source_title' => $sourceTitle,
                        'total_items' => $totalItems,
                        'added_count' => $addedCount,
                        'error_count' => $errorCount,
                        'added_items' => $addedItems,
                        'error_items' => $errorItems
                    ]
                ]);
                
            } catch (Exception $e) {
                DB::rollback();
                throw $e;
            }
            
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to add multiple items to queue: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Toggle shuffle mode for a user
     *
     * @param \Illuminate\Http\Request $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function toggleShuffle(Request $request)
    {
        try {
            // Validate request
            $validated = $request->validate([
                'user_id' => 'required|string',
                'shuffle_mode' => 'required|boolean'
            ]);
            
            // Get or create user playback state
            $playbackState = UserPlaybackState::getOrCreate($validated['user_id']);
            
            // Update shuffle mode
            $playbackState->shuffle_mode = $validated['shuffle_mode'];
            $playbackState->updated_at = now();
            $playbackState->save();
            
            // If shuffle is being turned on, generate shuffle order for existing queue items
            if ($validated['shuffle_mode']) {
                $this->generateShuffleOrder($validated['user_id']);
            }
            
            return response()->json([
                'status' => 'success',
                'message' => $validated['shuffle_mode'] ? 'Shuffle enabled' : 'Shuffle disabled',
                'data' => [
                    'shuffle_mode' => $validated['shuffle_mode']
                ]
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to toggle shuffle: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Generate new shuffle order for user's queue
     *
     * @param string $userId
     * @return \Illuminate\Http\JsonResponse
     */
    public function reshuffleQueue($userId)
    {
        try {
            // Check if user has shuffle mode enabled
            $playbackState = UserPlaybackState::where('user_id', $userId)->first();
            
            if (!$playbackState || !$playbackState->shuffle_mode) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Shuffle mode is not enabled'
                ], 400);
            }
            
            $this->generateShuffleOrder($userId);
            
            return response()->json([
                'status' => 'success',
                'message' => 'Queue reshuffled successfully'
            ]);
        } catch (Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to reshuffle queue: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Generate shuffle order for user's queue items
     *
     * @param string $userId
     * @return void
     */
    private function generateShuffleOrder($userId)
    {
        // Get user queue
        $userQueue = UserQueue::where('user_id', $userId)->first();
        
        if (!$userQueue) {
            return;
        }
        
        // Get all queue items
        $queueItems = QueueContent::where('queue_id', $userQueue->id)
            ->get();
        
        if ($queueItems->count() < 2) {
            // Don't shuffle if there's less than 2 items
            return;
        }
        
        // Create array of shuffle orders
        $shuffleOrders = range(1, $queueItems->count());
        shuffle($shuffleOrders);
        
        // Assign shuffle orders to queue items
        foreach ($queueItems as $index => $item) {
            $item->shuffle_order = $shuffleOrders[$index];
            $item->save();
        }
    }
}
