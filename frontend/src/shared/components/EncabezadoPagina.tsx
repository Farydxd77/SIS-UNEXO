import type { ReactNode } from 'react';

/**
 * Titulo de pagina como en las vistas Blade:
 * <div class="d-flex justify-content-between align-items-center mb-3">
 *   <div><h2 class="mb-0">…</h2><small class="text-secondary">…</small></div> [acciones]
 * </div>
 */
export function EncabezadoPagina({ titulo, descripcion, acciones }: { titulo: string; descripcion?: ReactNode; acciones?: ReactNode }) {
    return (
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
                <h2 className="mb-0">{titulo}</h2>
                {descripcion && <small className="text-secondary">{descripcion}</small>}
            </div>
            {acciones && <div className="d-flex flex-wrap gap-2">{acciones}</div>}
        </div>
    );
}
