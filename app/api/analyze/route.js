import { NextResponse } from 'next/server';
import { extractColors, extractFonts, fetchExternalStyles } from '@/lib/extract';

export async function POST(request) {
    try {
        const { url } = await request.json();

        if (!url) {
            return NextResponse.json({ error: 'URL is required' }, { status: 400 });
        }

        // Validate URL
        try {
            new URL(url);
        } catch (e) {
            return NextResponse.json({ error: 'Invalid URL format. Please include http:// or https://' }, { status: 400 });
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
        return NextResponse.json({ error: 'Internal Server Error: ' + error.message }, { status: 500 });
    }
}
