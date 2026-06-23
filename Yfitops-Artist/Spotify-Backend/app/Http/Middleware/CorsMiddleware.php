<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CorsMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Xử lý preflight OPTIONS request
        if ($request->isMethod('OPTIONS')) {
            $response = response('', 200);
        } else {
            $response = $next($request);
        }

        // Always set CORS headers for specified origins
        $origin = $request->headers->get('Origin');
        
        // Allow specific origins (development and production URLs)
        $allowedOrigins = [

            'https://artist.yfitops.online',
            'https://api.artist.yfitops.online',
            // Development URLs (uncomment when needed)
            // 'http://localhost:5173', 
            // 'http://localhost:3000', 
            // 'http://127.0.0.1:5173', 
            // 'http://127.0.0.1:3000',
        ];
        
        if ($origin && in_array($origin, $allowedOrigins)) {
            $response->headers->set('Access-Control-Allow-Origin', $origin);
        } else {
           // Fallback to production domain
            $response->headers->set('Access-Control-Allow-Origin', 'https://artist.yfitops.online');
        }
        
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, X-XSRF-TOKEN');
        $response->headers->set('Access-Control-Allow-Credentials', 'true');
        $response->headers->set('Access-Control-Max-Age', '86400');

        return $response;
    }
} 