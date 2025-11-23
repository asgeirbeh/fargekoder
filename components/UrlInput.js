'use client';

import { useState } from 'react';
import styles from './UrlInput.module.css';

export default function UrlInput({ onAnalyze, isLoading }) {
    const [url, setUrl] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        setError('');

        if (!url) {
            setError('Vennligst skriv inn en URL');
            return;
        }

        try {
            new URL(url);
        } catch (e) {
            setError('Vennligst skriv inn en gyldig URL (f.eks. https://example.com)');
            return;
        }

        onAnalyze(url);
    };

    return (
        <div className={styles.container}>
            <form className={styles.form} onSubmit={handleSubmit}>
                <input
                    type="url"
                    className={styles.input}
                    placeholder="Skriv inn nettside-URL (f.eks. https://stripe.com)"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={isLoading}
                />
                <button type="submit" className={styles.button} disabled={isLoading}>
                    {isLoading ? 'Analyserer...' : 'Analyser'}
                </button>
            </form>
            {error && <p className={styles.error}>{error}</p>}
        </div>
    );
}
