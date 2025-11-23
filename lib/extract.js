import * as cheerio from 'cheerio';

const COLOR_REGEX = /(#[0-9a-fA-F]{3,8}|rgba?\([\d\s,./%]+\)|hsla?\([\d\s,./%]+\))/g;
const FONT_REGEX = /font-family:\s*([^;}]+)/g;

export async function extractColors(html, cssContent) {
    const colorCounts = new Map();
    const combinedContent = html + cssContent;

    const matches = combinedContent.match(COLOR_REGEX);
    if (matches) {
        matches.forEach(color => {
            const normalized = normalizeColor(color.toLowerCase());
            colorCounts.set(normalized, (colorCounts.get(normalized) || 0) + 1);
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
    // Convert rgb to hex for consistency
    if (color.startsWith('rgb')) {
        const match = color.match(/\d+/g);
        if (match && match.length >= 3) {
            const r = parseInt(match[0]);
            const g = parseInt(match[1]);
            const b = parseInt(match[2]);
            return rgbToHex([r, g, b]);
        }
    }
    return color;
}

function rgbToHex([r, g, b]) {
    return "#" + [r, g, b].map(x => {
        const hex = x.toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    }).join('');
}

function areColorsSimilar(color1, color2) {
    // Simple similarity check - can be improved
    if (color1 === color2) return true;

    // Convert both to RGB for comparison
    const rgb1 = hexToRgb(color1);
    const rgb2 = hexToRgb(color2);

    if (!rgb1 || !rgb2) return false;

    // Calculate color distance (Euclidean distance in RGB space)
    const distance = Math.sqrt(
        Math.pow(rgb1[0] - rgb2[0], 2) +
        Math.pow(rgb1[1] - rgb2[1], 2) +
        Math.pow(rgb1[2] - rgb2[2], 2)
    );

    // Colors are similar if distance is less than 30
    return distance < 30;
}

function hexToRgb(hex) {
    // Remove # if present
    hex = hex.replace('#', '');

    // Handle 3-digit hex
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

    const genericFonts = ['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui'];

    let match;
    while ((match = FONT_REGEX.exec(combinedContent)) !== null) {
        const fontFamilies = match[1].split(',').map(f => f.trim().replace(/['"]/g, ''));
        fontFamilies.forEach(f => {
            if (f && !genericFonts.includes(f.toLowerCase())) {
                fontCounts.set(f, (fontCounts.get(f) || 0) + 1);
            }
        });
    }

    // Sort by frequency and limit to top 5 fonts
    return Array.from(fontCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([font]) => font);
}

export async function extractLogo(html, baseUrl) {
    const $ = cheerio.load(html);
    let logo = '';

    // 1. Check og:image
    logo = $('meta[property="og:image"]').attr('content');
    if (logo) return resolveUrl(logo, baseUrl);

    // 2. Check twitter:image
    logo = $('meta[name="twitter:image"]').attr('content');
    if (logo) return resolveUrl(logo, baseUrl);

    // 3. Check for img with id or class containing 'logo'
    const logoImg = $('img[id*="logo"], img[class*="logo"], img[src*="logo"]').first();
    if (logoImg.length > 0) {
        logo = logoImg.attr('src');
        if (logo) return resolveUrl(logo, baseUrl);
    }

    // 4. Check favicon
    logo = $('link[rel="icon"], link[rel="shortcut icon"]').attr('href');
    if (logo) return resolveUrl(logo, baseUrl);

    return null;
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
    // Fetch styles in parallel
    const promises = stylesheets.map(url =>
        fetch(url).then(res => res.text()).catch(() => '')
    );

    const results = await Promise.all(promises);
    cssContent = results.join('\n');

    // Add inline styles
    $('style').each((i, el) => {
        cssContent += $(el).html() + '\n';
    });

    return cssContent;
}
