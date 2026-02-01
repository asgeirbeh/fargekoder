'use client';

import { useState, useRef } from 'react';
import ColorThief from 'colorthief';
import { rgbToHex } from '@/lib/colorUtils';
import styles from './ImageUpload.module.css';

export default function ImageUpload({ onColorsExtracted }) {
    const [preview, setPreview] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState(null);
    const fileInputRef = useRef(null);

    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

    const handleFile = (file) => {
        setError(null);

        if (!file) return;

        // Validate file type
        if (!file.type.startsWith('image/')) {
            setError('Vennligst velg en bildefil');
            return;
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            setError(`Bildet er for stort. Maksimal størrelse er ${MAX_FILE_SIZE / 1024 / 1024} MB`);
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                setPreview(img.src);
                extractColors(img);
            };
            img.onerror = () => {
                setError('Kunne ikke laste bildet');
            };
            img.src = e.target.result;
        };
        reader.onerror = () => {
            setError('Kunne ikke lese filen');
        };
        reader.readAsDataURL(file);
    };

    const extractColors = (img) => {
        const colorThief = new ColorThief();
        // Make sure image is loaded
        if (img.complete) {
            try {
                const palette = colorThief.getPalette(img, 10);
                const hexPalette = palette.map(rgb => rgbToHex(rgb));
                onColorsExtracted(hexPalette);
            } catch (e) {
                console.error('Error extracting colors', e);
            }
        }
    };

    const onDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const onDragLeave = () => {
        setIsDragging(false);
    };

    const onDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    return (
        <div className={styles.container}>
            <div
                className={`${styles.dropzone} ${isDragging ? styles.active : ''}`}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                onClick={() => fileInputRef.current?.click()}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    className={styles.hiddenInput}
                    accept="image/*"
                    onChange={(e) => handleFile(e.target.files[0])}
                />
                <span className={styles.label}>Eller last opp et bilde</span>
                <span className={styles.subLabel}>Dra & slipp eller klikk for å velge (maks 10 MB)</span>
            </div>

            {error && (
                <div style={{ color: '#ef4444', marginTop: '1rem', textAlign: 'center' }}>
                    {error}
                </div>
            )}

            {preview && (
                <img src={preview} alt="Preview" className={styles.preview} />
            )}
        </div>
    );
}
