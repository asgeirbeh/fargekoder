'use client';

import PaletteSuggestions from './PaletteSuggestions';
import styles from './ResultsView.module.css';

export default function ResultsView({ data }) {
    const { colors, fonts, warning } = data;

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
    };

    if ((!colors || colors.length === 0) && (!fonts || fonts.length === 0)) {
        return (
            <div className={styles.container}>
                {warning && <div className={styles.warning}>{warning}</div>}
                <div className={styles.emptyState}>
                    <p>Ingen farger eller fonter ble funnet på denne siden.</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            {warning && <div className={styles.warning}>{warning}</div>}

            {colors && colors.length > 0 && (
                <section className={styles.section}>
                    <h2 className={styles.title}>Fargepalett</h2>
                    <div className={styles.grid}>
                        {colors.map((color, index) => (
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
                    <PaletteSuggestions sourceColors={colors} />
                </section>
            )}

            {fonts && fonts.length > 0 && (
                <section className={styles.section}>
                    <h2 className={styles.title}>Typografi</h2>
                    <div className={styles.fontList}>
                        {fonts.map((font, index) => (
                            <div key={index} className={styles.fontCard}>
                                <div className={styles.fontName} style={{ fontFamily: font }}>{font}</div>
                                <div className={styles.fontPreview} style={{ fontFamily: font }}>
                                    Sphinx of black quartz, judge my vow
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
}
