import { NextResponse } from 'next/server';
import { extractColors, extractFonts, extractLogo, fetchExternalStyles } from '@/lib/extract';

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
            return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
        }

        const response = await fetch(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (compatible; ColorFontExtractor/1.0;)',
            },
        });

        if (!response.ok) {
            return NextResponse.json({ error: 'Failed to fetch URL' }, { status: response.status });
        }

        const html = await response.text();
        const cssContent = await fetchExternalStyles(html, url);

        const [colors, fonts, logo] = await Promise.all([
            extractColors(html, cssContent),
            extractFonts(html, cssContent),
            extractLogo(html, url),
        ]);

        return NextResponse.json({
            colors,
            fonts,
            logo,
        });
    } catch (error) {
        console.error('Analysis error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
