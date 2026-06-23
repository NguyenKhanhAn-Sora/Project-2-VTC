<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Download;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Response;

class DownloadController extends Controller
{
    /**
     * Download audio file and serve it with proper headers for download
     */    public function downloadAudio(Request $request)
    {
        try {            // Quick validation first
            $request->validate([
                'url' => 'required|url',
                'filename' => 'required|string|max:255',
                'content_id' => 'required|string',
                'content_type' => 'required|in:track,podcast'
            ]);

            // Check if user is authenticated
            $user = $request->user();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Authentication required'
                ], 401);
            }

            // Check if user has premium subscription
            if ($user->account_type !== 'premium') {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Premium subscription required for downloads'
                ], 403);
            }            $audioUrl = $request->input('url');
            $filename = $request->input('filename');
            $contentId = $request->input('content_id');
            $contentType = $request->input('content_type');
            
            // Generate download token for tracking
            $downloadToken = Download::generateDownloadToken();

            $allowedPatterns = [
                'spotify-lite-storage.s3.ap-southeast-2.amazonaws.com',
                's3.ap-southeast-2.amazonaws.com/spotify-lite-storage',
            ];
            
            $isAllowed = false;
            
            // Quick check - use strpos for better performance than str_contains
            foreach ($allowedPatterns as $pattern) {
                if ($pattern && strpos($audioUrl, $pattern) !== false) {
                    $isAllowed = true;
                    break; // Exit loop immediately when found
                }
            }
            
            $response = Http::withOptions([
                'verify' => false, // Disable SSL verification for development
                'timeout' => 15,   // Reduced from 30 to 15 seconds
                'connect_timeout' => 5  // Reduced from 10 to 5 seconds
            ])->get($audioUrl);
            
            if (!$response->successful()) {

                
                return response()->json([
                    'status' => 'error',
                    'message' => 'Failed to fetch audio file: HTTP ' . $response->status()
                ], 404);
            }              $audioContent = $response->body();
            $httpContentType = $response->header('Content-Type') ?: 'audio/mpeg';
            
            // Keep original filename for display, but create safe version for download
            $originalFilename = $filename;
            
            // Create safe filename only for file system compatibility
            $safeFilename = $filename;
            
            // Single operation to replace dangerous characters for file system
            $safeFilename = preg_replace('/[<>:"|?*\\\\\/\x00-\x1f]/', '_', $safeFilename);
            
            // Trim and ensure not empty
            $safeFilename = trim($safeFilename, '. ') ?: 'audio_file';
            
            // Ensure .mp3 extension
            if (!str_ends_with(strtolower($safeFilename), '.mp3')) {
                $safeFilename .= '.mp3';
            }
            
            // Create download record to track this download
            try {
                $downloadRecord = Download::create([
                    'download_token' => $downloadToken,
                    'user_id' => $user->user_id,
                    'content_id' => $contentId,
                    'content_type' => $contentType,
                    'path' => $audioUrl,
                    'status' => 'initiated',
                    'file_size' => strlen($audioContent),
                    'original_filename' => $originalFilename,
                    'safe_filename' => $safeFilename
                ]);
                
            } catch (\Exception $e) {
            }// Return the file with proper download headers
            $encodedOriginalFilename = rawurlencode($originalFilename);      
            // Get the request origin for CORS
            $origin = request()->headers->get('Origin');
            $allowedOrigins = [
                'https://yfitops.online',
                'https://api.yfitops.online',
            ];
            $allowedOrigin = in_array($origin, $allowedOrigins) ? $origin : 'https://yfitops.online';
            return response($audioContent, 200)
                ->header('Content-Type', $httpContentType)
                ->header('Content-Disposition', 'attachment; filename="' . $safeFilename . '"; filename*=UTF-8\'\'' . $encodedOriginalFilename)
                ->header('Content-Length', strlen($audioContent))
                ->header('X-Download-Token', $downloadToken)
                ->header('Cache-Control', 'no-cache, no-store, must-revalidate')
                ->header('Pragma', 'no-cache')
                ->header('Expires', '0')
                ->header('Access-Control-Allow-Origin', $allowedOrigin)
                ->header('Access-Control-Allow-Credentials', 'true')
                ->header('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type, X-Download-Token');

        } catch (\Exception $e) {           
            return response()->json([
                'status' => 'error',
                'message' => 'Download failed: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Confirm download completion
     */
    public function confirmDownload(Request $request)
    {
        try {
            $request->validate([
                'download_token' => 'required|string'
            ]);

            $downloadToken = $request->input('download_token');
            
            // Find the download record
            $download = Download::where('download_token', $downloadToken)->first();
            
            if (!$download) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Download record not found'
                ], 404);
            }

            // Check if user owns this download
            $user = $request->user();
            if (!$user || $download->user_id !== $user->user_id) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Unauthorized'
                ], 403);
            }

            // Update download status to completed
            $download->update([
                'status' => 'completed',
                'completed_at' => now()
            ]);

            return response()->json([
                'status' => 'success',
                'message' => 'Download confirmed'
            ]);

        } catch (\Exception $e) {

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to confirm download'
            ], 500);
        }
    }

    /**
     * Get user download history
     */
    public function getDownloadHistory(Request $request)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Authentication required'
                ], 401);
            }

            $downloads = Download::where('user_id', $user->user_id)
                ->where('status', 'completed')
                ->with(['user'])
                ->orderBy('completed_at', 'desc')
                ->paginate(20);

            return response()->json([
                'status' => 'success',
                'downloads' => $downloads
            ]);

        } catch (\Exception $e) {

            return response()->json([
                'status' => 'error',
                'message' => 'Failed to get download history'
            ], 500);
        }
    }

    /**
     * Stream audio file for preview (optional)
     */
    public function streamAudio(Request $request)
    {
        try {
            $request->validate([
                'url' => 'required|url'
            ]);

            $audioUrl = $request->input('url');              // Same security checks as download (optimized)
            $allowedPatterns = [
                'spotify-lite-storage.s3.ap-southeast-2.amazonaws.com',
                's3.ap-southeast-2.amazonaws.com/spotify-lite-storage',
            ];
            
            $isAllowed = false;
            
            foreach ($allowedPatterns as $pattern) {
                if ($pattern && strpos($audioUrl, $pattern) !== false) {
                    $isAllowed = true;
                    break;
                }
            }
            $response = Http::withOptions([
                'verify' => false, // Disable SSL verification for development
                'timeout' => 15,   // Reduced from 30 to 15 seconds
                'connect_timeout' => 5  // Reduced from 10 to 5 seconds
            ])->get($audioUrl);
            
            if (!$response->successful()) {
                
                return response()->json([
                    'status' => 'error',
                    'message' => 'Failed to fetch audio file for streaming: HTTP ' . $response->status()
                ], 404);
            }

            $audioContent = $response->body();
            $contentType = $response->header('Content-Type') ?: 'audio/mpeg';

            // Return the file for streaming
            return response($audioContent, 200)
                ->header('Content-Type', $contentType)
                ->header('Accept-Ranges', 'bytes')
                ->header('Cache-Control', 'public, max-age=3600');

        } catch (\Exception $e) {

            return response()->json([
                'status' => 'error',
                'message' => 'Streaming failed: ' . $e->getMessage()
            ], 500);
        }
    }
}
