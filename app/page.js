'use client';

import { useState } from 'react';
import UrlInput from '@/components/UrlInput';
import ImageUpload from '@/components/ImageUpload';
import ResultsView from '@/components/ResultsView';
import styles from './page.module.css';

export default function Home() {
    const [data, setData] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleAnalyze = async (url) => {
        setIsLoading(true);
        setError('');
        setData(null);

        try {
            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url }),
            });

            const result = await res.json();

            if (!res.ok) {
                throw new Error(result.error || 'Kunne ikke analysere URL');
            }

            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleImageColors = (colors) => {
        setData({ colors, fonts: [], logo: null });
        setError('');
    };

    return (
        <main className={styles.main}>
            <div className={styles.hero}>
                <img src="/m51-logo.png" alt="M51 Marketing" className={styles.logo} />
                <h1 className={styles.title}>Fargekoder</h1>
                <p className={styles.subtitle}>
                    Skriv inn en nettside-URL for å finne fargepalett, typografi og logo.
                </p>
                <UrlInput onAnalyze={handleAnalyze} isLoading={isLoading} />
                <ImageUpload onColorsExtracted={handleImageColors} />
                {error && <div className={styles.error}>{error}</div>}
            </div>

            {data && <ResultsView data={data} />}
        </main>
    );
}

