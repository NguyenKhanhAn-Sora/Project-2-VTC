<?php

namespace App\Http\Controllers;

use App\Models\TrackReport;
use App\Models\Track;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Log;

class ReportController extends Controller
{
    /**
     * Submit a report for a track
     */
    public function reportTrack(Request $request)
    {
        try {
            // Get authenticated user
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Authentication required'
                ], 401);
            }

            // Validate input
            $validator = Validator::make($request->all(), [
                'track_id' => 'required|string|exists:tracks,track_id',
                'reason' => 'required|string|in:copyright,inappropriate_content,spam,hate_speech,violence,other',
                'additional_details' => 'nullable|string|max:5000' // Generous character limit
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $trackId = $request->input('track_id');
            $reason = $request->input('reason');
            $additionalDetails = $request->input('additional_details');

            // Check if track exists
            $track = Track::find($trackId);
            if (!$track) {
                return response()->json([
                    'success' => false,
                    'message' => 'Track not found'
                ], 404);
            }

            // Check if user has already reported this track for the same reason
            $existingReport = TrackReport::where('user_id', $user->user_id)
                ->where('track_id', $trackId)
                ->where('reason', $reason)
                ->where('status', '!=', 'dismissed') // Allow new reports if previous was dismissed
                ->first();

            if ($existingReport) {
                return response()->json([
                    'success' => false,
                    'message' => 'You have already reported this track for this reason',
                    'existing_report' => [
                        'report_id' => $existingReport->report_id,
                        'status' => $existingReport->status,
                        'submitted_at' => $existingReport->report_date->format('Y-m-d H:i:s')
                    ]
                ], 409);
            }

            // Limit number of reports per user per day to prevent spam
            $todayReportsCount = TrackReport::where('user_id', $user->user_id)
                ->whereDate('report_date', today())
                ->count();

            if ($todayReportsCount >= 10) { // Reasonable daily limit
                return response()->json([
                    'success' => false,
                    'message' => 'You have reached the daily limit for submitting reports. Please try again tomorrow.'
                ], 429);
            }

            // Create the report
            DB::beginTransaction();
            try {
                $report = TrackReport::create([
                    'user_id' => $user->user_id,
                    'track_id' => $trackId,
                    'reason' => $reason,
                    'additional_details' => $additionalDetails,
                    'status' => 'pending'
                ]);

                DB::commit();

                return response()->json([
                    'success' => true,
                    'message' => 'Report submitted successfully. Thank you for helping keep our platform safe.',
                    'data' => [
                        'report_id' => $report->report_id,
                        'status' => $report->status,
                        'submitted_at' => $report->report_date->format('Y-m-d H:i:s')
                    ]
                ], 201);

            } catch (\Exception $e) {
                DB::rollback();

                return response()->json([
                    'success' => false,
                    'message' => 'Failed to submit report. Please try again.'
                ], 500);
            }

        } catch (\Exception $e) {

            return response()->json([
                'success' => false,
                'message' => 'An error occurred while processing your request'
            ], 500);
        }
    }

    /**
     * Get user's submitted reports
     */
    public function getUserReports(Request $request)
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Authentication required'
                ], 401);
            }

            $page = $request->input('page', 1);
            $perPage = min($request->input('per_page', 10), 50); // Max 50 per page

            $reports = TrackReport::with(['track:track_id,title,artist_name'])
                ->where('user_id', $user->user_id)
                ->orderBy('report_date', 'desc')
                ->paginate($perPage, ['*'], 'page', $page);

            return response()->json([
                'success' => true,
                'data' => $reports->items(),
                'pagination' => [
                    'current_page' => $reports->currentPage(),
                    'per_page' => $reports->perPage(),
                    'total' => $reports->total(),
                    'last_page' => $reports->lastPage()
                ]
            ]);

        } catch (\Exception $e) {

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch reports'
            ], 500);
        }
    }

    /**
     * Get report statistics (for admin use later)
     */
    public function getReportStats()
    {
        try {
            $stats = [
                'total_reports' => TrackReport::count(),
                'pending_reports' => TrackReport::pending()->count(),
                'investigating_reports' => TrackReport::investigating()->count(),
                'resolved_reports' => TrackReport::resolved()->count(),
                'reports_by_reason' => TrackReport::select('reason', DB::raw('count(*) as count'))
                    ->groupBy('reason')
                    ->pluck('count', 'reason'),
                'recent_reports' => TrackReport::with(['track:track_id,title', 'user:user_id,display_name'])
                    ->orderBy('report_date', 'desc')
                    ->limit(10)
                    ->get()
            ];

            return response()->json([
                'success' => true,
                'data' => $stats
            ]);

        } catch (\Exception $e) {

            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch statistics'
            ], 500);
        }
    }

    /**
     * Check if user can submit a report based on time restriction (30 minutes)
     */
    public function checkReportCooldown()
    {
        try {
            $user = Auth::user();
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Authentication required'
                ], 401);
            }

            // Get the most recent report from this user
            $lastReport = TrackReport::where('user_id', $user->user_id)
                ->orderBy('report_date', 'desc')
                ->first();

            if (!$lastReport) {
                // No previous reports, user can report
                return response()->json([
                    'success' => true,
                    'can_report' => true,
                    'message' => 'You can submit a report'
                ]);
            }

            // Calculate time difference in seconds for more accurate calculation
            $lastReportTime = $lastReport->report_date;
            $currentTime = now();
        
            
            // Calculate time difference using timestamps for accuracy
            $lastReportTimestamp = $lastReportTime->timestamp;
            $currentTimestamp = $currentTime->timestamp;
            $secondsSinceLastReport = $currentTimestamp - $lastReportTimestamp;
            $cooldownSeconds = 30 * 60; // 30 minutes in seconds


            // Check if 30 minutes (1800 seconds) have passed
            if ($secondsSinceLastReport >= $cooldownSeconds) {
                return response()->json([
                    'success' => true,
                    'can_report' => true,
                    'message' => 'You can submit a report'
                ]);
            } else {
                $remainingSeconds = $cooldownSeconds - $secondsSinceLastReport;
                $remainingMinutes = ceil($remainingSeconds / 60); // Round up to next minute
                
                return response()->json([
                    'success' => true,
                    'can_report' => false,
                    'remaining_minutes' => $remainingMinutes,
                    'remaining_seconds' => $remainingSeconds,
                    'message' => "You must wait {$remainingMinutes} more minute(s) before submitting another report",
                    'last_report_time' => $lastReportTime->format('Y-m-d H:i:s'),
                    'current_time' => $currentTime->format('Y-m-d H:i:s'),
                    'seconds_since_last_report' => $secondsSinceLastReport
                ]);
            }

        } catch (\Exception $e) {

            return response()->json([
                'success' => false,
                'message' => 'An error occurred while checking report status'
            ], 500);
        }
    }
}
