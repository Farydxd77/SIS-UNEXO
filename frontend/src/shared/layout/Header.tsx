import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { BuscadorGlobal } from '@/shared/components/BuscadorGlobal';
import { PanelPreferencias } from '@/shared/components/PanelPreferencias';
import { useNavegacion } from '@/shared/hooks/useNavegacion';

function iniciales(nombre: string, apellidos: string | null): string {
    return `${nombre.charAt(0)}${(apellidos ?? '').charAt(0)}`.toUpperCase();
}

/** Barra superior del layout original: migas, usuario y "Salir"; mas buscador y apariencia. */
export function Header({ alAbrirMenu }: { alAbrirMenu: () => void }) {
    const { usuario, cerrarSesion } = useAuth();
    const { migas, inicio } = useNavegacion();

    return (
        <header className="superior">
            <div className="d-flex align-items-center gap-3 min-w-0">
                <button className="btn-menu d-lg-none" type="button" onClick={alAbrirMenu} aria-label="Abrir menú">
                    <i className="bi bi-list" />
                </button>
                <nav className="migas" aria-label="Ruta">
                    {inicio.ruta ? <Link to={inicio.ruta}>{inicio.texto}</Link> : <span>{inicio.texto}</span>}
                    {migas.map((miga, indice) => (
                        <Fragment key={`${miga.texto}-${indice}`}>
                            <span className="sep">/</span>
                            {miga.ruta && indice < migas.length - 1 ? (
                                <Link to={miga.ruta}>{miga.texto}</Link>
                            ) : (
                                <span className={indice === migas.length - 1 ? 'actual' : undefined}>{miga.texto}</span>
                            )}
                        </Fragment>
                    ))}
                </nav>
            </div>

            <div className="flex-grow-1 d-none d-md-flex justify-content-center px-3">
                <BuscadorGlobal />
            </div>

            <div className="usuario">
                <PanelPreferencias />

                {usuario && (
                    <Link to="/perfil" className="d-flex align-items-center gap-2 text-reset text-decoration-none" title="Mi perfil">
                        <span className="iniciales">{iniciales(usuario.nombre, usuario.apellidos)}</span>
                        <span className="nombre d-none d-md-block">
                            {usuario.nombre_completo}
                            <small>{usuario.rol ? usuario.rol.charAt(0).toUpperCase() + usuario.rol.slice(1) : 'sin rol'}</small>
                        </span>
                    </Link>
                )}

                <button type="button" className="btn btn-salir" onClick={() => void cerrarSesion()}>
                    <i className="bi bi-box-arrow-right me-1" />
                    Salir
                </button>
            </div>
        </header>
    );
}
