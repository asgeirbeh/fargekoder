// Palette generation based on color theory and modern design trends

/**
 * Generates color palette suggestions based on extracted colors
 * @param {string[]} sourceColors - Array of hex colors from the website
 * @param {number} paletteIndex - Index to determine which type of palette to generate
 * @returns {Object} Palette object with name, colors, and description
 */
export function generatePalette(sourceColors, paletteIndex = 0) {
    if (!sourceColors || sourceColors.length === 0) {
        return null;
    }

    // Find the first valid color to use as base
    let baseColor = null;
    let baseHSL = null;

    // First pass: Try to find a colorful color (not grayscale, not too dark/light)
    for (const color of sourceColors) {
        const hsl = hexToHSL(color);
        if (!isNaN(hsl[0])) {
            const [h, s, l] = hsl;
            // Check for "colorful" - saturation > 10% and lightness between 10% and 90%
            if (s > 10 && l > 10 && l < 90) {
                baseColor = color;
                baseHSL = hsl;
                break;
            }
        }
    }

    // Fallback: If no colorful color found, use the first valid color
    if (!baseColor) {
        for (const color of sourceColors) {
            const hsl = hexToHSL(color);
            if (!isNaN(hsl[0])) {
                baseColor = color;
                baseHSL = hsl;
                break;
            }
        }
    }

    if (!baseColor || !baseHSL) {
        return null;
    }

    const paletteTypes = [
        { name: 'Analog Harmoni', generator: generateAnalogous },
        { name: 'Komplementær Kontrast', generator: generateComplementary },
        { name: 'Triadisk Balanse', generator: generateTriadic },
        { name: 'Monokromatisk Eleganse', generator: generateMonochromatic },
        { name: 'Delt Komplementær', generator: generateSplitComplementary },
        { name: 'Moderne Livlig', generator: generateModernVibrant },
        { name: 'Dempet Profesjonell', generator: generateMutedProfessional },
        { name: 'Høy Kontrast Modig', generator: generateHighContrast },
        { name: 'Mørk & Mystisk', generator: generateDarkMode },
        { name: 'Lys & Luftig', generator: generateLightMode },
        { name: 'Natur & Jord', generator: generateEarthTones },
        { name: 'Cyberpunk Neon', generator: generateCyberpunk },
    ];

    const typeIndex = paletteIndex % paletteTypes.length;
    const paletteType = paletteTypes[typeIndex];

    const colors = paletteType.generator(baseHSL, sourceColors);

    return {
        name: paletteType.name,
        colors: colors.map(hsl => hslToHex(hsl)),
        description: getPaletteDescription(paletteType.name),
    };
}

function generateAnalogous(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s, l],
        [(h + 30) % 360, s * 0.9, l * 1.1],
        [(h + 60) % 360, s * 0.8, l],
        [(h - 30 + 360) % 360, s * 0.9, l * 0.9],
        [(h - 60 + 360) % 360, s, l * 1.05],
    ];
}

function generateComplementary(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    const complement = (h + 180) % 360;
    return [
        [h, s, l],
        [h, s * 0.7, l * 1.2],
        [complement, s, l],
        [complement, s * 0.7, l * 1.2],
        [(h + 90) % 360, s * 0.5, l * 1.1],
    ];
}

function generateTriadic(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s, l],
        [(h + 120) % 360, s, l],
        [(h + 240) % 360, s, l],
        [h, s * 0.6, l * 1.15],
        [(h + 120) % 360, s * 0.6, l * 1.15],
    ];
}

function generateMonochromatic(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s, l * 0.3],
        [h, s, l * 0.5],
        [h, s, l],
        [h, s * 0.5, l * 1.2],
        [h, s * 0.3, l * 1.4],
    ];
}

function generateSplitComplementary(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    const complement = (h + 180) % 360;
    return [
        [h, s, l],
        [(complement - 30 + 360) % 360, s, l],
        [(complement + 30) % 360, s, l],
        [h, s * 0.6, l * 1.15],
        [complement, s * 0.4, l * 1.2],
    ];
}

function generateModernVibrant(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, Math.min(s * 1.3, 100), l],
        [(h + 45) % 360, Math.min(s * 1.2, 100), l * 0.95],
        [(h + 90) % 360, Math.min(s * 1.1, 100), l],
        [(h + 180) % 360, Math.min(s * 1.25, 100), l * 1.05],
        [(h + 270) % 360, Math.min(s * 1.15, 100), l],
    ];
}

function generateMutedProfessional(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s * 0.4, l * 0.8],
        [(h + 30) % 360, s * 0.3, l * 0.9],
        [(h + 60) % 360, s * 0.35, l * 1.1],
        [(h + 180) % 360, s * 0.3, l],
        [h, s * 0.2, l * 1.3],
    ];
}

function generateHighContrast(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s, l * 0.2],
        [h, s, l * 0.4],
        [h, s, l],
        [(h + 180) % 360, s, l * 1.4],
        [(h + 180) % 360, s, l * 1.6],
    ];
}

function generateDarkMode(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s * 0.2, 10], // Very dark background
        [h, s * 0.3, 20], // Dark surface
        [h, s * 0.8, 80], // Primary accent
        [(h + 180) % 360, s * 0.7, 70], // Secondary accent
        [h, s * 0.1, 90], // Text
    ];
}

function generateLightMode(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s * 0.1, 98], // Very light background
        [h, s * 0.2, 92], // Light surface
        [h, s * 0.8, 40], // Primary accent
        [(h + 180) % 360, s * 0.6, 50], // Secondary accent
        [h, s * 0.3, 20], // Text
    ];
}

function generateEarthTones(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    // Shift hue towards orange/brown/green if needed, or just desaturate
    return [
        [h, s * 0.3, 30], // Dark earth
        [h, s * 0.2, 50], // Mid earth
        [(h + 30) % 360, s * 0.4, 70], // Light earth
        [(h + 150) % 360, s * 0.2, 40], // Greenish accent
        [h, s * 0.1, 90], // Off-white
    ];
}

function generateCyberpunk(baseHSL, sourceColors) {
    const [h, s, l] = baseHSL;
    return [
        [h, s * 0.8, 10], // Dark background
        [(h + 180) % 360, 100, 50], // Neon complement
        [(h + 60) % 360, 100, 60], // Neon adjacent
        [(h - 60 + 360) % 360, 100, 60], // Neon adjacent 2
        [h, 100, 50], // Neon base
    ];
}

function getPaletteDescription(name) {
    const descriptions = {
        'Analog Harmoni': 'Tilstøtende farger for et harmonisk, sammenhengende utseende',
        'Komplementær Kontrast': 'Motsatte farger for maksimal visuell effekt',
        'Triadisk Balanse': 'Jevnt fordelte farger for livlig, balansert design',
        'Monokromatisk Eleganse': 'Variasjoner av én farge for sofistikert enkelhet',
        'Delt Komplementær': 'Balansert kontrast med rik fargevariasjon',
        'Moderne Livlig': 'Mettet, energiske farger for dristige design',
        'Dempet Profesjonell': 'Subtile, raffinerte toner for profesjonell estetikk',
        'Høy Kontrast Modig': 'Sterk kontrast for dramatiske, tilgjengelige design',
        'Mørk & Mystisk': 'Dype, mørke toner med lyse aksenter for moderne grensesnitt',
        'Lys & Luftig': 'Lyse, lette farger for et rent og åpent uttrykk',
        'Natur & Jord': 'Organiske, nedtonede farger inspirert av naturen',
        'Cyberpunk Neon': 'Futuristiske neonfarger på mørk bakgrunn',
    };
    return descriptions[name] || '';
}

// Color conversion utilities

function hexToHSL(hex) {
    // Remove # if present
    hex = hex.replace('#', '');

    // Handle 3-digit hex
    if (hex.length === 3) {
        hex = hex.split('').map(char => char + char).join('');
    }

    const r = parseInt(hex.substring(0, 2), 16) / 255;
    const g = parseInt(hex.substring(2, 4), 16) / 255;
    const b = parseInt(hex.substring(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h, s, l = (max + min) / 2;

    if (max === min) {
        h = s = 0; // achromatic
    } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);

        switch (max) {
            case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / d + 2) / 6; break;
            case b: h = ((r - g) / d + 4) / 6; break;
        }
    }

    return [h * 360, s * 100, l * 100];
}

function hslToHex([h, s, l]) {
    // Clamp values
    h = h % 360;
    if (h < 0) h += 360;
    s = Math.max(0, Math.min(100, s));
    l = Math.max(0, Math.min(100, l));

    h = h / 360;
    s = s / 100;
    l = l / 100;

    let r, g, b;

    if (s === 0) {
        r = g = b = l;
    } else {
        const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1 / 6) return p + (q - p) * 6 * t;
            if (t < 1 / 2) return q;
            if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
            return p;
        };

        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;

        r = hue2rgb(p, q, h + 1 / 3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1 / 3);
    }

    const toHex = x => {
        const hex = Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16);
        return hex.length === 1 ? '0' + hex : hex;
    };

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
