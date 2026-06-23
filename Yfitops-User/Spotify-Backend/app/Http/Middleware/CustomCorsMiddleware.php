<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class CustomCorsMiddleware
{
    public function handle(Request $request, Closure $next)
    {
        $origin = $request->headers->get('Origin');
        
        // Define allowed origins (production first)
        $allowedOrigins = [
            'https://yfitops.online',
            'https://api.yfitops.online',
            // Development (uncomment when needed)
            // 'http://localhost:5173',
            // 'http://localhost:3000',
        ];
        
        $allowedOrigin = in_array($origin, $allowedOrigins) ? $origin : 'https://yfitops.online';
        
        // Handle preflight OPTIONS request
        if ($request->getMethod() === 'OPTIONS') {
            return response('', 200)
                ->header('Access-Control-Allow-Origin', $allowedOrigin)
                ->header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
                ->header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin')
                ->header('Access-Control-Allow-Credentials', 'true')
                ->header('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type, Cache-Control, Pragma, Expires')
                ->header('Access-Control-Max-Age', '86400');
        }

        $response = $next($request);

        // Add CORS headers to actual response
        $response->headers->set('Access-Control-Allow-Origin', $allowedOrigin);
        $response->headers->set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
        $response->headers->set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
        $response->headers->set('Access-Control-Allow-Credentials', 'true');
        $response->headers->set('Access-Control-Expose-Headers', 'Content-Disposition, Content-Length, Content-Type, Cache-Control, Pragma, Expires');
        $response->headers->set('Access-Control-Max-Age', '86400');

        return $response;
    }
}
