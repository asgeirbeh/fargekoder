import { NextResponse } from 'next/server';
import { extractColors, extractFonts, fetchExternalStyles } from '@/lib/extract';
import { rateLimit } from '@/lib/rateLimiter';

// Validate URL to prevent SSRF attacks
function isValidAndSafeUrl(urlString) {
    try {
        const url = new URL(urlString);

        // Only allow http and https protocols
        if (!['http:', 'https:'].includes(url.protocol)) {
            return { valid: false, error: 'Only HTTP and HTTPS protocols are allowed' };
        }

        // Block localhost and private IP ranges
        const hostname = url.hostname.toLowerCase();

        // Block localhost variants
        if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0' || hostname === '::1') {
            return { valid: false, error: 'Access to localhost is not allowed' };
        }

        // Block private IP ranges (IPv4)
        const ipv4Regex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
        const match = hostname.match(ipv4Regex);
        if (match) {
            const [, a, b] = match.map(Number);
            // Check for private IP ranges: 10.x.x.x, 172.16-31.x.x, 192.168.x.x, 169.254.x.x (link-local)
            if (
                a === 10 ||
                (a === 172 && b >= 16 && b <= 31) ||
                (a === 192 && b === 168) ||
                (a === 169 && b === 254)
            ) {
                return { valid: false, error: 'Access to private IP addresses is not allowed' };
            }
        }

        // Block IPv6 private addresses
        if (hostname.includes(':') && (
            hostname.startsWith('fc') ||
            hostname.startsWith('fd') ||
            hostname.startsWith('fe80')
        )) {
            return { valid: false, error: 'Access to private IPv6 addresses is not allowed' };
        }

        return { valid: true };
    } catch {
        return { valid: false, error: 'Invalid URL format. Please include http:// or https://' };
    }
}

export async function POST(request) {
    try {
        // Get client IP for rate limiting
        const forwarded = request.headers.get('x-forwarded-for');
        const ip = forwarded ? forwarded.split(',')[0] : request.headers.get('x-real-ip') || 'unknown';

        // Apply rate limiting: 10 requests per minute per IP
        const rateLimitResult = rateLimit(ip, 10, 60000);
        if (!rateLimitResult.allowed) {
            return NextResponse.json(
                { error: `Too many requests. Please try again in ${rateLimitResult.retryAfter} seconds.` },
                {
                    status: 429,
                    headers: {
                        'Retry-After': String(rateLimitResult.retryAfter),
                        'X-RateLimit-Limit': '10',
                        'X-RateLimit-Remaining': '0',
                    },
                }
            );
        }

        const { url } = await request.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        // Validate URL for security
        const validation = isValidAndSafeUrl(url);
        if (!validation.valid) {
            return NextResponse.json({ error: validation.error }, { status: 400 });
        }

        console.log(`Analyzing URL: ${url}`);

        let response;
        try {
            response = await fetch(url, {
                headers: {
                    'User-Agent': 'Mozilla/5.0 (compatible; ColorFontExtractor/1.0;)',
                },
                signal: AbortSignal.timeout(10000) // 10s timeout
            });
        } catch (fetchError) {
            console.error('Fetch error:', fetchError);
            return NextResponse.json({
                error: `Could not access the website. ${fetchError.name === 'TimeoutError' ? 'Request timed out.' : 'Please check if the URL is correct and accessible.'}`
            }, { status: 502 });
        }

        if (!response.ok) {
            console.error(`Fetch failed with status: ${response.status}`);
            return NextResponse.json({ error: `Failed to fetch URL (Status: ${response.status})` }, { status: response.status });
        }

        const html = await response.text();

        let cssContent = '';
        try {
            cssContent = await fetchExternalStyles(html, url);
        } catch (cssError) {
            console.warn('Failed to fetch some external styles:', cssError);
            // Continue without external styles
        }

        const [colors, fonts] = await Promise.all([
            extractColors(html, cssContent),
            extractFonts(html, cssContent),
        ]);

        if (colors.length === 0 && fonts.length === 0) {
            return NextResponse.json({
                colors: [],
                fonts: [],
                warning: 'No significant colors or fonts found. The site might be using canvas, heavy JavaScript rendering, or blocking extraction.'
            });
        }

        return NextResponse.json({
            colors,
            fonts,
        });
    } catch (error) {
        console.error('Analysis error:', error);
        // Don't expose internal error details to clients
        return NextResponse.json({ error: 'An error occurred while analyzing the website. Please try again later.' }, { status: 500 });
    }
}
