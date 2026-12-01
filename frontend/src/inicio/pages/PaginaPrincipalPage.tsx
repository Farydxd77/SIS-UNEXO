import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { inicioApi } from '@/inicio/api';
import { CursoImagen } from '@/inicio/components/CursoImagen';

/** Pagina principal publica: mismo diseno que inicio.blade.php. */
export function PaginaPrincipalPage() {
    const { estado, usuario } = useAuth();
    const { datos, cargando, error } = useConsulta('inicio.pagina-principal', () => inicioApi.paginaPrincipal(), []);
    const programas = datos?.programas ?? [];
    const proximasCohortes = datos?.proximas_cohortes ?? [];

    return (
        <>
            {/* Portada: bienvenida sobria con las cifras a la derecha. */}
            <section className="hero-unexo p-4 mb-4">
                <div className="row align-items-center g-4">
                    <div className="col-lg-8">
                        <h1 className="mb-2">Bienvenido a la formación continua UNEXO</h1>
                        <p className="mb-3 text-secondary">
                            Programas y módulos en línea, con clases en vivo por Meet, docentes especializados y seguimiento de tu avance académico.
                        </p>
                        <div className="d-flex flex-wrap gap-2">
                            <a href="#programas" className="btn btn-primary">
                                Ver cursos
                            </a>
                            {estado === 'autenticado' ? (
                                <Link to={usuario?.rol === 'administrador' ? '/dashboard' : '/area-personal'} className="btn btn-outline-secondary">
                                    Ir a mi panel
                                </Link>
                            ) : (
                                <Link to="/login" className="btn btn-outline-secondary">
                                    Iniciar sesión
                                </Link>
                            )}
                        </div>
                    </div>
                    <div className="col-lg-4">
                        <div className="d-flex flex-column gap-3 border-start ps-lg-4">
                            <div className="cifra d-flex align-items-center gap-3">
                                <i className="bi bi-journal-bookmark" />
                                <div>
                                    <div className="numero">{cargando ? '…' : programas.length}</div>
                                    <div className="etiqueta">programas abiertos</div>
                                </div>
                            </div>
                            <div className="cifra d-flex align-items-center gap-3">
                                <i className="bi bi-calendar-event" />
                                <div>
                                    <div className="numero">{cargando ? '…' : proximasCohortes.length}</div>
                                    <div className="etiqueta">próximas cohortes</div>
                                </div>
                            </div>
                            <div className="cifra d-flex align-items-center gap-3">
                                <i className="bi bi-camera-video" />
                                <div>
                                    <div className="numero">100%</div>
                                    <div className="etiqueta">clases en vivo por Meet</div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {error && <Alerta tipo="peligro">No se pudo cargar la oferta: {error}</Alerta>}

            <section id="programas" className="mb-4">
                <h2 className="h3 border-bottom pb-2 mb-3">Cursos disponibles</h2>
                {cargando ? (
                    <Cargando />
                ) : (
                    <div className="row g-3">
                        {programas.map((programa) => (
                            <div key={programa.id} className="col-sm-6 col-xl-3">
                                <div className="card curso-tarjeta h-100">
                                    <CursoImagen semilla={programa.id} alto={120} />
                                    <div className="card-body">
                                        <div className="curso-categoria mb-1">Programa &middot; {programa.codigo}</div>
                                        <div className="curso-nombre mb-2">{programa.nombre}</div>
                                        <p className="card-text small text-secondary mb-0">{programa.descripcion}</p>
                                    </div>
                                    <div className="card-footer bg-white d-flex justify-content-between small">
                                        <span>
                                            <i className="bi bi-book me-1" />
                                            {programa.modulos_count} módulo(s)
                                        </span>
                                        <span className="fw-semibold">Bs {programa.precio}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {programas.length === 0 && <div className="col-12 text-secondary">No hay programas abiertos en este momento.</div>}
                    </div>
                )}
            </section>

            <section className="mb-4">
                <h2 className="h3 border-bottom pb-2 mb-3">Próximas cohortes</h2>
                <div className="card shadow-sm">
                    <div className="table-responsive">
                        <table className="table tabla-compacta align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Cohorte</th>
                                    <th>Programa</th>
                                    <th>Inicio</th>
                                    <th>Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {proximasCohortes.map((cohorte) => (
                                    <tr key={cohorte.id}>
                                        <td className="fw-semibold">{cohorte.nombre}</td>
                                        <td>{cohorte.programa}</td>
                                        <td className="text-nowrap">{cohorte.fecha_inicio}</td>
                                        <td>
                                            <span className={`badge text-bg-${cohorte.estado.color}`}>{cohorte.estado.etiqueta}</span>
                                        </td>
                                    </tr>
                                ))}
                                {!cargando && proximasCohortes.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="text-center text-secondary py-4">
                                            Pronto anunciaremos nuevas cohortes.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
                <p className="small text-secondary mt-2">Para inscribirte, contacta con UNEXO.</p>
            </section>
        </>
    );
}
