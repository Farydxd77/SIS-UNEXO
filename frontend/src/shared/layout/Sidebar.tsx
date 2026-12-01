import { Link, NavLink, useLocation } from 'react-router-dom';
import { api } from '@/api/cliente';
import { useAuth } from '@/auth/hooks/useAuth';
import { Logo } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { useNavegacion } from '@/shared/hooks/useNavegacion';

interface CursoEnMarcha {
    grupo: { id: number; nombre: string };
}

/** Cursos que el usuario cursa o dicta y estan en progreso (grupo "Cursos en marcha"). */
async function cargarCursosEnMarcha(): Promise<CursoEnMarcha['grupo'][]> {
    const { data } = await api.get<{ cursando: CursoEnMarcha[]; impartiendo: CursoEnMarcha[] }>('/cursos', { params: { filtro: 'en-progreso' } });

    return [...data.impartiendo, ...data.cursando].map((curso) => curso.grupo);
}

/**
 * Menu lateral azul marino, igual que el del layout Blade original:
 * "Mi espacio", "Cursos en marcha" y "Administracion" con sus subpaginas.
 * Las opciones salen de GET /api/v1/menu segun el rol del usuario.
 */
export function Sidebar({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
    const { menu, tienePermiso } = useAuth();
    const { areaActual, subActual } = useNavegacion();
    const { pathname } = useLocation();
    const verCursos = tienePermiso('cursos.ver');
    const { datos: cursos } = useConsulta('menu.cursos-en-marcha', () => (verCursos ? cargarCursosEnMarcha() : Promise.resolve([])), [verCursos]);

    const principal = menu.filter((item) => item.seccion === 'principal');
    const administracion = menu.filter((item) => item.seccion === 'administracion');

    return (
        <>
            <aside className={`lateral offcanvas-lg offcanvas-start ${abierto ? 'show' : ''}`} id="lateral" tabIndex={-1} aria-label="Menú principal">
                <div className="d-flex align-items-start justify-content-between">
                    <Link to="/" className="marca" onClick={alCerrar}>
                        <Logo alto={46} tono="claro" />
                    </Link>
                    <button type="button" className="btn-close d-lg-none m-3" aria-label="Cerrar menú" onClick={alCerrar} />
                </div>

                <nav className="grupo" aria-label="Mi espacio">
                    <div className="grupo-titulo">Mi espacio</div>
                    {principal.map((item) => (
                        <NavLink key={item.ruta} to={item.ruta} end className={({ isActive }) => `item ${isActive ? 'active' : ''}`} onClick={alCerrar}>
                            <i className={`bi ${item.icono ?? 'bi-dot'}`} />
                            {item.texto}
                        </NavLink>
                    ))}
                </nav>

                {cursos && cursos.length > 0 && (
                    <nav className="grupo" aria-label="Cursos en marcha">
                        <div className="grupo-titulo">Cursos en marcha</div>
                        {cursos.map((grupo) => (
                            <Link key={grupo.id} to={`/grupos/${grupo.id}`} className={`item ${pathname.startsWith(`/grupos/${grupo.id}`) ? 'active' : ''}`} onClick={alCerrar}>
                                <i className="bi bi-play-btn" />
                                <span className="curso">{grupo.nombre}</span>
                            </Link>
                        ))}
                    </nav>
                )}

                {administracion.length > 0 && (
                    <nav className="grupo" aria-label="Administración">
                        <div className="grupo-titulo">Administración</div>
                        {administracion.map((area) => {
                            const activa = areaActual?.ruta === area.ruta;

                            return (
                                <div key={area.ruta}>
                                    <Link to={area.ruta} className={`item ${activa ? 'active' : ''}`} onClick={alCerrar}>
                                        <i className={`bi ${area.icono ?? 'bi-dot'}`} />
                                        {area.texto}
                                    </Link>
                                    {activa &&
                                        area.hijos.length > 1 &&
                                        area.hijos.map((sub) => (
                                            <Link key={sub.ruta} to={sub.ruta} className={`sub ${subActual?.ruta === sub.ruta ? 'active' : ''}`} onClick={alCerrar}>
                                                {sub.texto}
                                            </Link>
                                        ))}
                                </div>
                            );
                        })}
                    </nav>
                )}
            </aside>

            {abierto && <div className="offcanvas-backdrop fade show d-lg-none" onClick={alCerrar} aria-hidden />}
        </>
    );
}
