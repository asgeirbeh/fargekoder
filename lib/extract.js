import * as cheerio from 'cheerio';

// Improved regex to be more precise and avoid some false positives
const COLOR_REGEX = /(#[0-9a-fA-F]{3,8}|rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(?:,\s*[\d.]+\s*)?\)|hsla?\(\s*\d+\s*,\s*[\d.]+%?\s*,\s*[\d.]+%?\s*(?:,\s*[\d.]+\s*)?\))/g;
const CSS_VAR_REGEX = /(--[^:\s]+)\s*:\s*([^;]+)/g;
const FONT_REGEX = /font-family:\s*([^;}]+)/g;

export async function extractColors(html, cssContent) {
    const colorCounts = new Map();
    const cssVariables = new Map();

    // Clean HTML: remove scripts, styles (we have cssContent), and comments
    const $ = cheerio.load(html);
    $('script, style, noscript, iframe, svg').remove();
    const cleanHtml = $('body').text();

    const combinedContent = cleanHtml + cssContent;

    // 1. Extract CSS variables definitions
    let varMatch;
    while ((varMatch = CSS_VAR_REGEX.exec(combinedContent)) !== null) {
        const [_, name, value] = varMatch;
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

function rgbToHex([r, g, b]) {
    return "#" + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}

// Helper for HSL to Hex
function hslToHex([h, s, l]) {
    l /= 100;
    const a = s * Math.min(l, 1 - l) / 100;
    const f = n => {
        const k = (n + h / 30) % 12;
        const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');   // convert to Hex and prefix "0" if needed
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}


function areColorsSimilar(color1, color2) {
    if (color1 === color2) return true;

    const rgb1 = hexToRgb(color1);
    const rgb2 = hexToRgb(color2);

    if (!rgb1 || !rgb2) return false;

    // Euclidean distance
    const distance = Math.sqrt(
        Math.pow(rgb1[0] - rgb2[0], 2) +
        Math.pow(rgb1[1] - rgb2[1], 2) +
        Math.pow(rgb1[2] - rgb2[2], 2)
    );

    // Increased threshold slightly to group more similar colors
    return distance < 45;
}

function hexToRgb(hex) {
    hex = hex.replace('#', '');
    if (hex.length === 3) {
        hex = hex.split('').map(char => char + char).join('');
    }
    if (hex.length !== 6) return null;
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    return [r, g, b];
}

export async function extractFonts(html, cssContent) {
    const fontCounts = new Map();
    const combinedContent = html + cssContent;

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
    } catch (e) {
        return url;
    }
}

export async function fetchExternalStyles(html, baseUrl) {
    const $ = cheerio.load(html);
    const stylesheets = [];

    $('link[rel="stylesheet"]').each((i, el) => {
        const href = $(el).attr('href');
        if (href) {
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
