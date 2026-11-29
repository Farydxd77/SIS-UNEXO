import { config } from '@/lib/config';
import { useVisitasPagina } from '@/shared/hooks/useVisitasPagina';

/** Pie de pagina de TODAS las vistas, con el contador de visitas de la pagina actual. */
export function Footer() {
    const visitas = useVisitasPagina();

    return (
        <footer className="mt-auto border-t border-borde bg-superficie px-4 py-4 text-sm text-texto-suave">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                    © {new Date().getFullYear()} {config.nombreApp} · INF513 Tecnología Web
                </span>
                <span aria-live="polite">
                    👁️ Visitas a esta página: <strong className="text-texto">{visitas === null ? '—' : visitas.toLocaleString('es-BO')}</strong>
                </span>
            </div>
        </footer>
    );
}
