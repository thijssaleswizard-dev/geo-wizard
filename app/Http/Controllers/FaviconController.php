<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * Favicon proxy with fallbacks.
 *
 * Google's favicon service returns a generic globe (with HTTP 404) for sites it has not indexed an icon for,
 * e.g. wiggersparket.nl, even when the site declares a valid <link rel="icon">. The browser still renders
 * that globe, so the frontend never falls back. This endpoint checks the real HTTP status and tries
 * DuckDuckGo (which reads the site's declared icon) before giving up with a 404, so the UI can show its
 * letter fallback.
 *
 * Security: the domain is validated against a strict hostname allow-pattern and is only ever sent as a
 * parameter to two fixed, hardcoded hosts. No user-controlled URL is fetched (no SSRF).
 * TODO(security): this route is public (rate-limited only), consistent with the existing /api routes which
 * are currently unauthenticated. Move behind auth once the app uses Laravel session/sanctum auth for its UI.
 */
class FaviconController extends Controller
{
    private const MAX_BYTES = 262144; // 256 KB
    private const ALLOWED_TYPES = ['image/png', 'image/x-icon', 'image/vnd.microsoft.icon', 'image/jpeg', 'image/gif', 'image/webp'];

    public function show(Request $request): Response
    {
        $domain = strtolower(trim((string) $request->query('domain', '')));
        $domain = preg_replace('#^https?://#', '', $domain);
        $domain = preg_replace('#^www\.#', '', $domain);
        $domain = explode('/', $domain)[0];

        $size = (int) $request->query('sz', 64);
        $size = max(16, min(128, $size));

        // Strict hostname validation: labels of a-z0-9-, a dot-separated TLD, max 253 chars
        if (strlen($domain) > 253 || !preg_match('/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/', $domain)) {
            return response('', 404);
        }

        $cacheKey = 'favicon_v1_' . md5("{$domain}|{$size}");
        $cached = Cache::get($cacheKey);

        if ($cached === null) {
            $cached = $this->fetchIcon($domain, $size) ?? ['missing' => true];
            // Cache hits for 7 days, misses for 1 day
            Cache::put($cacheKey, $cached, empty($cached['missing']) ? now()->addDays(7) : now()->addDay());
        }

        if (!empty($cached['missing'])) {
            return response('', 404, ['Cache-Control' => 'public, max-age=3600']);
        }

        return response(base64_decode($cached['body']), 200, [
            'Content-Type' => $cached['type'],
            'Cache-Control' => 'public, max-age=604800',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function fetchIcon(string $domain, int $size): ?array
    {
        $sources = [
            // Google first: best quality when it has the icon. A 404 means "no icon" (generic globe body).
            'https://www.google.com/s2/favicons?' . http_build_query(['domain' => $domain, 'sz' => $size]),
            // DuckDuckGo reads the site's declared <link rel="icon">; returns 404 when nothing is found.
            'https://icons.duckduckgo.com/ip3/' . rawurlencode($domain) . '.ico',
        ];

        foreach ($sources as $url) {
            try {
                $res = Http::timeout(5)->withHeaders(['User-Agent' => 'Mozilla/5.0'])->get($url);
                if (!$res->successful()) {
                    continue;
                }
                $type = strtolower(trim(explode(';', (string) $res->header('Content-Type'))[0]));
                $body = $res->body();
                if (!in_array($type, self::ALLOWED_TYPES, true) || $body === '' || strlen($body) > self::MAX_BYTES) {
                    continue;
                }
                return ['type' => $type, 'body' => base64_encode($body)];
            } catch (\Throwable $e) {
                Log::debug('[Favicon proxy] source failed for ' . $domain . ': ' . $e->getMessage());
            }
        }

        return null;
    }
}
