import type { Paginado } from '@/api/tipos';

export function Paginacion({ meta, alCambiar }: { meta: Paginado<unknown>['meta']; alCambiar: (pagina: number) => void }) {
    if (meta.last_page <= 1) {
        return null;
    }

    return (
        <nav aria-label="Paginación" className="mt-4 flex items-center justify-between gap-2 text-sm">
            <span className="text-texto-suave">
                {meta.from}–{meta.to} de {meta.total}
            </span>
            <div className="flex gap-2">
                <button type="button" disabled={meta.current_page <= 1} onClick={() => alCambiar(meta.current_page - 1)} className="rounded-tema border border-borde px-3 py-1 disabled:opacity-50">
                    Anterior
                </button>
                <span className="px-2 py-1">
                    {meta.current_page} / {meta.last_page}
                </span>
                <button type="button" disabled={meta.current_page >= meta.last_page} onClick={() => alCambiar(meta.current_page + 1)} className="rounded-tema border border-borde px-3 py-1 disabled:opacity-50">
                    Siguiente
                </button>
            </div>
        </nav>
    );
}
