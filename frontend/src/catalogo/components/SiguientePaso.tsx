import { Link } from 'react-router-dom';
import type { Programa } from '../tipos';

interface Props {
    programa: Programa;
    /** true cuando ya se esta en la pantalla del programa y sus modulos. */
    enEdicion?: boolean;
    enviando: boolean;
    alAbrir: () => void;
}

/** Que le falta al programa y cual es el siguiente paso (programas/siguiente-paso). */
export function SiguientePaso({ programa, enEdicion = false, enviando, alAbrir }: Props) {
    const asignados = programa.modulos?.length ?? programa.modulos_count ?? 0;
    const faltan = Math.max(0, programa.cantidad_modulos - asignados);
    const tieneCohortes = (programa.cohortes_count ?? programa.cohortes?.length ?? 0) > 0;
    const estado = programa.estado_comercial;

    if (estado === 'borrador' && faltan > 0) {
        return (
            <div className="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <strong>Siguiente paso: agregar los módulos.</strong>{' '}
                    {asignados === 0 ? 'Todavía no tiene ninguno; necesita al menos uno.' : `Tiene ${asignados} de ${programa.cantidad_modulos}.`}{' '}
                    {enEdicion ? 'Haz clic en los módulos disponibles de abajo y guarda.' : 'Cuando estén todos podrás abrir el programa.'}
                </div>
                {!enEdicion && (
                    <Link to={`/programas/${programa.id}/editar`} className="btn btn-sm btn-unexo">
                        <i className="bi bi-plus-lg me-1" />
                        Agregar módulos
                    </Link>
                )}
            </div>
        );
    }

    if (estado === 'borrador') {
        return (
            <div className="alert alert-success d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <strong>Siguiente paso: abrir el programa.</strong> Ya tiene sus {asignados} módulos. Al abrirlo se abren también sus módulos y ya
                    puedes crearle cohortes.
                </div>
                <form
                    className="m-0"
                    onSubmit={(evento) => {
                        evento.preventDefault();
                        alAbrir();
                    }}
                >
                    <button type="submit" className="btn btn-sm btn-success" disabled={enviando}>
                        <i className="bi bi-unlock me-1" />
                        Abrir programa
                    </button>
                </form>
            </div>
        );
    }

    if (estado === 'abierto' && !tieneCohortes) {
        return (
            <div className="alert alert-info d-flex flex-wrap justify-content-between align-items-center gap-2">
                <div>
                    <strong>Siguiente paso: crear una cohorte.</strong> Es la edición con fechas del programa; al crearla se generan solos los grupos de
                    cada módulo.
                </div>
                <Link to={`/cohortes/nueva?programa=${programa.id}`} className="btn btn-sm btn-unexo">
                    <i className="bi bi-calendar-plus me-1" />
                    Crear cohorte
                </Link>
            </div>
        );
    }

    return null;
}
