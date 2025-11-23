'use client';

import { useState, useRef } from 'react';
import ColorThief from 'colorthief';
import styles from './ImageUpload.module.css';

export default function ImageUpload({ onColorsExtracted }) {
    const [preview, setPreview] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef(null);

    const handleFile = (file) => {
        if (!file || !file.type.startsWith('image/')) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                setPreview(img.src);
                extractColors(img);
            };
            img.src = e.target.result;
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

    const rgbToHex = ([r, g, b]) => {
        return "#" + [r, g, b].map(x => {
            const hex = x.toString(16);
            return hex.length === 1 ? '0' + hex : hex;
        }).join('');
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
                <span className={styles.subLabel}>Dra & slipp eller klikk for å velge</span>
            </div>

            {preview && (
                <img src={preview} alt="Preview" className={styles.preview} />
            )}
        </div>
    );
}
