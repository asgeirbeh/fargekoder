'use client';

import React from 'react';

class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, error };
    }

    componentDidCatch(error, errorInfo) {
        // Log error to console or error tracking service
        console.error('Error caught by boundary:', error, errorInfo);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    padding: '2rem',
                    textAlign: 'center',
                    maxWidth: '600px',
                    margin: '2rem auto'
                }}>
                    <h2 style={{ color: '#ef4444', marginBottom: '1rem' }}>
                        Noe gikk galt
                    </h2>
                    <p style={{ marginBottom: '1.5rem', color: '#6b7280' }}>
                        En uventet feil har oppstått. Vennligst prøv å laste siden på nytt.
                    </p>
                    <button
                        onClick={() => window.location.reload()}
                        style={{
                            padding: '0.75rem 1.5rem',
                            backgroundColor: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '0.5rem',
                            cursor: 'pointer',
                            fontSize: '1rem'
                        }}
                    >
                        Last siden på nytt
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
