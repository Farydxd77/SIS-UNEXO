import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from '@/auth/context/AuthContext';
import { AppRouter } from '@/routers/AppRouter';
import { ConsultasProvider } from '@/shared/context/ConsultasProvider';
import { PreferenciasProvider } from '@/shared/context/PreferenciasContext';
import '@/styles/app.css';

/**
 * Punto de entrada de la capa de presentacion (React SPA).
 * Consume la capa de negocio unicamente por la API REST (/api/v1).
 */
const raiz = document.getElementById('app');

if (raiz) {
    createRoot(raiz).render(
        <StrictMode>
            <PreferenciasProvider>
                <ConsultasProvider>
                    <AuthProvider>
                        <AppRouter />
                    </AuthProvider>
                </ConsultasProvider>
            </PreferenciasProvider>
        </StrictMode>,
    );
}
