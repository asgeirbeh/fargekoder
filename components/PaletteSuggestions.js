'use client';

import { useState } from 'react';
import { generatePalette } from '@/lib/paletteGenerator';
import styles from './PaletteSuggestions.module.css';

export default function PaletteSuggestions({ sourceColors }) {
    const [paletteIndex, setPaletteIndex] = useState(0);

    if (!sourceColors || sourceColors.length === 0) {
        return null;
    }

    const currentPalette = generatePalette(sourceColors, paletteIndex);

    if (!currentPalette) {
        return null;
    }

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
    };

    const handlePrevious = () => {
        setPaletteIndex(prev => prev - 1);
    };

    const handleNext = () => {
        setPaletteIndex(prev => prev + 1);
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h3 className={styles.title}>Foreslåtte Paletter</h3>
                <div className={styles.navigation}>
                    <button
                        className={styles.navButton}
                        onClick={handlePrevious}
                        disabled={paletteIndex === 0}
                        aria-label="Forrige palett"
                    >
                        ←
                    </button>
                    <span className={styles.counter}>
                        {paletteIndex + 1}
                    </span>
                    <button
                        className={styles.navButton}
                        onClick={handleNext}
                        aria-label="Neste palett"
                    >
                        →
                    </button>
                </div>
            </div>

            <div className={styles.paletteContent} key={paletteIndex}>
                <div className={styles.paletteName}>{currentPalette.name}</div>
                <div className={styles.paletteDescription}>{currentPalette.description}</div>

                <div className={styles.colorGrid}>
                    {currentPalette.colors.map((color, index) => (
                        <div
                            key={index}
                            className={styles.colorCard}
                            onClick={() => copyToClipboard(color)}
                            title="Klikk for å kopiere"
                        >
                            <div
                                className={styles.colorPreview}
                                style={{ backgroundColor: color }}
                            />
                            <div className={styles.colorInfo}>
                                <div className={styles.colorHex}>{color}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
