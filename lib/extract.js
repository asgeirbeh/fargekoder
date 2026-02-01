import * as cheerio from 'cheerio';
import { rgbToHex, hslToHex, areColorsSimilar } from './colorUtils';

// Improved regex to be more precise and avoid some false positives
const COLOR_REGEX = /(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)|hsla?\(\s*\d+\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(?:,\s*[\d.]+\s*)?\))/g;
const CSS_VAR_REGEX = /(--[^:\s]+)\s*:\s*([^;]+)/g;
const FONT_REGEX = /font-family:\s*([^;}]+)/g;

// Security: Limit input size to prevent ReDoS attacks
const MAX_CONTENT_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_STYLESHEETS = 20; // Limit number of external stylesheets

function truncateContent(content, maxSize = MAX_CONTENT_SIZE) {
    if (typeof content !== 'string') return '';
    return content.length > maxSize ? content.substring(0, maxSize) : content;
}

export async function extractColors(html, cssContent) {
    const colorCounts = new Map();
    const cssVariables = new Map();

    // Truncate inputs to prevent ReDoS attacks
    html = truncateContent(html);
    cssContent = truncateContent(cssContent);

    // Clean HTML: remove scripts, styles (we have cssContent), and comments
    const $ = cheerio.load(html);
    $('script, style, noscript, iframe, svg').remove();
    const cleanHtml = $('body').text();

    const combinedContent = truncateContent(cleanHtml + cssContent);

    // 1. Extract CSS variables definitions
    let varMatch;
    while ((varMatch = CSS_VAR_REGEX.exec(combinedContent)) !== null) {
        const [, name, value] = varMatch;
        // Only store if value looks like a color
        if (value.match(/#[0-9a-fA-F]{3,8}|rgba?\(|hsla?\(/)) {
            cssVariables.set(name.trim(), value.trim());
        }
    }

    // 2. Extract colors
    const matches = combinedContent.match(COLOR_REGEX);
    if (matches) {
        matches.forEach(color => {
            let resolvedColor = color;

            // Resolve CSS variable if needed (simple resolution)
            if (color.startsWith('var(')) {
                const varName = color.match(/var\((--[^)]+)\)/)?.[1];
                if (varName && cssVariables.has(varName)) {
                    resolvedColor = cssVariables.get(varName);
                } else {
                    return; // Skip unresolved variables
                }
            }

            const normalized = normalizeColor(resolvedColor.toLowerCase());
            if (normalized) {
                colorCounts.set(normalized, (colorCounts.get(normalized) || 0) + 1);
            }
        });
    }

    // Convert to array and sort by frequency
    const sortedColors = Array.from(colorCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([color]) => color);

    // Filter out very similar colors and limit to 10 main colors
    const distinctColors = [];
    for (const color of sortedColors) {
        if (distinctColors.length >= 10) break;

        // Check if this color is distinct from already selected colors
        if (!distinctColors.some(existing => areColorsSimilar(existing, color))) {
            distinctColors.push(color);
        }
    }

    return distinctColors;
}

function normalizeColor(color) {
    if (!color) return null;

    // Convert rgb/rgba to hex
    if (color.startsWith('rgb')) {
        const match = color.match(/\d+(\.\d+)?/g);
        if (match && match.length >= 3) {
            const r = parseInt(match[0]);
            const g = parseInt(match[1]);
            const b = parseInt(match[2]);
            // Ignore fully transparent
            if (match.length === 4 && parseFloat(match[3]) === 0) return null;
            return rgbToHex([r, g, b]);
        }
    }

    // Convert hsl/hsla to hex (basic support)
    if (color.startsWith('hsl')) {
        const match = color.match(/(\d+(\.\d+)?)/g);
        if (match && match.length >= 3) {
            const h = parseFloat(match[0]);
            const s = parseFloat(match[1]);
            const l = parseFloat(match[2]);
            // Ignore fully transparent
            if (match.length === 4 && parseFloat(match[3]) === 0) return null;
            return hslToHex([h, s, l]);
        }
        return null;
    }

    // Handle hex with alpha
    if (color.startsWith('#') && color.length > 7) {
        return color.substring(0, 7);
    }

    return color;
}

// Color utility functions now imported from colorUtils.js

export async function extractFonts(html, cssContent) {
    const fontCounts = new Map();

    // Truncate inputs to prevent ReDoS attacks
    html = truncateContent(html);
    cssContent = truncateContent(cssContent);

    const combinedContent = truncateContent(html + cssContent);

    const genericFonts = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'inherit', 'initial', 'unset'];

    let match;
    while ((match = FONT_REGEX.exec(combinedContent)) !== null) {
        // Split by comma, but be careful about quotes
        const fontFamilies = match[1].split(',').map(f => f.trim().replace(/['"]/g, ''));

        fontFamilies.forEach(f => {
            if (f && !genericFonts.includes(f.toLowerCase()) && f.length > 2) {
                fontCounts.set(f, (fontCounts.get(f) || 0) + 1);
            }
        });
    }

    return Array.from(fontCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([font]) => font);
}

function resolveUrl(url, baseUrl) {
    try {
        return new URL(url, baseUrl).href;
    } catch {
        return url;
    }
}

export async function fetchExternalStyles(html, baseUrl) {
    html = truncateContent(html);

    const $ = cheerio.load(html);
    const stylesheets = [];

    $('link[rel="stylesheet"]').each((i, el) => {
        const href = $(el).attr('href');
        if (href && stylesheets.length < MAX_STYLESHEETS) {
            stylesheets.push(resolveUrl(href, baseUrl));
        }
    });

    let cssContent = '';
    // Fetch styles in parallel with timeout
    const promises = stylesheets.map(url =>
        fetch(url, { signal: AbortSignal.timeout(3000) }) // 3s timeout
            .then(res => {
                if (!res.ok) throw new Error('Failed to load');
                return res.text();
            })
            .catch(() => '')
    );

    const results = await Promise.all(promises);
    cssContent = results.join('\n');

    $('style').each((i, el) => {
        cssContent += $(el).html() + '\n';
    });

    return cssContent;
}
