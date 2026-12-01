import { Link } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { inicioApi } from '@/inicio/api';

const numero = new Intl.NumberFormat('en-US');

/** Pasos para lanzar un programa: [titulo, ayuda, boton, destino]. */
const PASOS: [string, string, string, string][] = [
    ['Crea el programa con sus módulos', 'Todo en una sola pantalla: datos, módulos nuevos y existentes.', 'Nuevo programa', '/programas/nuevo'],
    ['Abre el programa', 'Cuando tiene todos sus módulos, pásalo de borrador a abierto.', 'Ver programas', '/programas'],
    ['Crea una cohorte', 'Es la edición con fechas. Genera sola un grupo por cada módulo.', 'Nueva cohorte', '/cohortes/nueva'],
    ['Asigna docentes, horarios y Meet', 'Se completa todo en una sola pantalla, desde la cohorte.', 'Ver cohortes', '/cohortes'],
    ['Inscribe a los alumnos', 'Busca a la persona por su documento y elige la cohorte o el módulo.', 'Inscribir alumno', '/matriculas/nueva'],
];

/** Accesos directos por area: [icono, categoria, descripcion, enlaces]. */
const AREAS: [string, string, string, [string, string][]][] = [
    ['bi-people', 'Usuarios', 'Cuentas, datos personales y roles del sistema.', [
        ['Ver lista de usuarios', '/usuarios'],
        ['Agregar un usuario', '/usuarios/nuevo'],
        ['Definir roles', '/roles'],
    ]],
    ['bi-journal-bookmark', 'Catálogo', 'Programas y los módulos que los componen.', [
        ['Gestionar programas', '/programas'],
        ['Gestionar módulos', '/modulos'],
        ['Ver la oferta pública', '/oferta'],
    ]],
    ['bi-calendar3', 'Planificación', 'Ediciones de cada programa y sus grupos.', [
        ['Cohortes vigentes', '/cohortes'],
        ['Crear una cohorte', '/cohortes/nueva'],
        ['Historial de cohortes', '/cohortes?vista=historial'],
        ['Gestionar grupos', '/grupos'],
    ]],
    ['bi-person-check', 'Matrículas', 'Inscripciones manuales y las que llegan del CRM.', [
        ['Inscribir un alumno', '/matriculas/nueva'],
        ['Ver matrículas', '/matriculas'],
    ]],
];

/** Panel general del administrador: mismo diseno que dashboard/administrador.blade.php. */
export function PanelGeneralPage() {
    const { datos, cargando, error } = useConsulta('inicio.panel-general', () => inicioApi.panelGeneral(), []);

    if (cargando && !datos) {
        return <Cargando />;
    }

    if (error || !datos) {
        return <Alerta tipo="peligro">{error ?? 'No se pudo cargar el panel.'}</Alerta>;
    }

    const { pendientes, cifras } = datos;
    const sinPendientes =
        pendientes.programas_en_borrador.length === 0 && pendientes.programas_sin_cohorte.length === 0 && pendientes.cohortes_por_completar.length === 0;

    const tarjetasCifra: [string, number, string, string, string][] = [
        ['bi-people', cifras.usuarios, 'Usuarios activos', `${cifras.docentes} docentes · ${cifras.estudiantes} estudiantes`, '/usuarios'],
        ['bi-journal-bookmark', cifras.programas, 'Programas', `${cifras.programas_abiertos} abiertos`, '/programas'],
        ['bi-book', cifras.modulos, 'Módulos', `${cifras.modulos_abiertos} abiertos`, '/modulos'],
        ['bi-person-check', cifras.matriculas_vigentes, 'Matrículas vigentes', `en ${cifras.cohortes} cohorte(s)`, '/matriculas'],
    ];

    return (
        <>
            <div className="encabezado-pagina">
                <div>
                    <div className="antetitulo">Administración del sitio</div>
                    <h1 className="mb-1">Panel del administrador</h1>
                    <p className="text-secondary mb-0">
                        Hola, {datos.usuario}. Este es el estado de UNEXO hoy, {datos.hoy}.
                    </p>
                </div>
                <div className="d-flex flex-wrap gap-2">
                    <Link to="/matriculas/nueva" className="btn btn-primary">
                        <i className="bi bi-person-plus me-1" />
                        Inscribir alumno
                    </Link>
                    <Link to="/cohortes/nueva" className="btn btn-outline-secondary">
                        <i className="bi bi-calendar-plus me-1" />
                        Nueva cohorte
                    </Link>
                </div>
            </div>

            {/* Guia: el camino completo, en orden, y lo que quedo a medio hacer. */}
            <div className="row g-3 mb-4">
                <div className="col-xl-7">
                    <div className="acceso-area">
                        <h2 className="h5 mb-1">¿Cómo lanzo un programa?</h2>
                        <p className="text-secondary small mb-3">Sigue estos pasos en orden. Cada uno te lleva a la pantalla correcta.</p>
                        <ol className="list-group list-group-flush">
                            {PASOS.map(([titulo, ayuda, boton, destino], indice) => (
                                <li key={titulo} className="list-group-item d-flex align-items-center gap-3 px-0">
                                    <span className="badge text-bg-dark">{indice + 1}</span>
                                    <div className="flex-grow-1">
                                        <div className="fw-semibold">{titulo}</div>
                                        <div className="small text-secondary">{ayuda}</div>
                                    </div>
                                    <Link to={destino} className="btn btn-sm btn-outline-primary text-nowrap">
                                        {boton}
                                    </Link>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>

                <div className="col-xl-5">
                    <div className="acceso-area">
                        <h2 className="h5 mb-1">Pendientes</h2>
                        <p className="text-secondary small mb-3">Lo que quedó a medio hacer y el paso que sigue.</p>
                        <ul className="list-group list-group-flush">
                            {pendientes.programas_en_borrador.map((programa) => (
                                <li key={`b${programa.id}`} className="list-group-item d-flex align-items-center gap-2 px-0">
                                    <div className="flex-grow-1 small">
                                        <div className="fw-semibold">{programa.nombre}</div>
                                        <div className="text-secondary">
                                            {programa.faltan > 0
                                                ? `Programa en borrador: le faltan ${programa.faltan} módulo(s).`
                                                : 'Programa en borrador: ya está listo para abrir.'}
                                        </div>
                                    </div>
                                    {programa.faltan > 0 ? (
                                        <Link to={`/programas/${programa.id}/editar`} className="btn btn-sm btn-outline-primary text-nowrap">
                                            Agregar módulos
                                        </Link>
                                    ) : (
                                        <Link to={`/programas/${programa.id}`} className="btn btn-sm btn-outline-primary text-nowrap">
                                            Abrirlo
                                        </Link>
                                    )}
                                </li>
                            ))}

                            {pendientes.programas_sin_cohorte.map((programa) => (
                                <li key={`s${programa.id}`} className="list-group-item d-flex align-items-center gap-2 px-0">
                                    <div className="flex-grow-1 small">
                                        <div className="fw-semibold">{programa.nombre}</div>
                                        <div className="text-secondary">Programa abierto, pero sin ninguna cohorte.</div>
                                    </div>
                                    <Link to={`/cohortes/nueva?programa=${programa.id}`} className="btn btn-sm btn-outline-primary text-nowrap">
                                        Crear cohorte
                                    </Link>
                                </li>
                            ))}

                            {pendientes.cohortes_por_completar.map((cohorte) => (
                                <li key={`c${cohorte.id}`} className="list-group-item d-flex align-items-center gap-2 px-0">
                                    <div className="flex-grow-1 small">
                                        <div className="fw-semibold">{cohorte.nombre}</div>
                                        <div className="text-secondary">{cohorte.grupos_por_completar} grupo(s) sin docente u horario.</div>
                                    </div>
                                    <Link to={`/cohortes/${cohorte.id}/asignar`} className="btn btn-sm btn-outline-primary text-nowrap">
                                        Completar
                                    </Link>
                                </li>
                            ))}

                            {sinPendientes && (
                                <li className="list-group-item px-0 text-secondary small">
                                    <i className="bi bi-check-circle text-success me-1" />
                                    Todo al día: no hay nada a medio hacer.
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Cifras del sitio. */}
            <div className="row g-3 mb-4">
                {tarjetasCifra.map(([icono, valor, etiqueta, detalle, destino]) => (
                    <div key={etiqueta} className="col-6 col-xl-3">
                        <Link to={destino} className="tarjeta-cifra">
                            <div className="d-flex justify-content-between align-items-start">
                                <span className="etiqueta">{etiqueta}</span>
                                <i className={`bi ${icono}`} />
                            </div>
                            <div className="numero">{numero.format(valor)}</div>
                            <div className="detalle">{detalle}</div>
                        </Link>
                    </div>
                ))}
            </div>

            {/* Accesos directos por area. */}
            <div className="row g-3 mb-4">
                {AREAS.map(([icono, categoria, descripcion, enlaces]) => (
                    <div key={categoria} className="col-md-6 col-xl-3">
                        <div className="acceso-area">
                            <div className="d-flex align-items-center gap-2 mb-1">
                                <i className={`bi ${icono}`} />
                                <h2 className="h5 mb-0">{categoria}</h2>
                            </div>
                            <p className="text-secondary small mb-2">{descripcion}</p>
                            <ul className="list-unstyled mb-0">
                                {enlaces.map(([texto, url]) => (
                                    <li key={texto}>
                                        <Link to={url}>
                                            <i className="bi bi-chevron-right me-1" />
                                            {texto}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                ))}
            </div>

            <div className="row g-3">
                <div className="col-xl-8">
                    <h5 className="mb-3">Grupos en convocatoria</h5>
                    <div className="table-responsive mb-4">
                        <table className="table table-hover tabla-compacta align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Grupo</th>
                                    <th>Docente</th>
                                    <th>Fechas</th>
                                    <th className="text-center">Cupo</th>
                                    <th>Para habilitar</th>
                                </tr>
                            </thead>
                            <tbody>
                                {datos.grupos_en_convocatoria.map((grupo) => (
                                    <tr key={grupo.id}>
                                        <td>
                                            <Link to={`/grupos/${grupo.id}`}>{grupo.nombre}</Link>
                                        </td>
                                        <td className="small">{grupo.docente ?? '--'}</td>
                                        <td className="small text-nowrap">{grupo.fechas}</td>
                                        <td className="text-center">
                                            <span className={`badge text-bg-${grupo.alcanzo_cupo_minimo ? 'success' : 'warning'}`}>{grupo.cupo}</span>
                                        </td>
                                        <td className="small">
                                            {grupo.listo_para_habilitar ? (
                                                <span className="text-success">Listo para habilitar</span>
                                            ) : (
                                                <span className="text-secondary">{grupo.faltantes}</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {datos.grupos_en_convocatoria.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="text-center text-secondary py-4">
                                            No hay grupos en convocatoria.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    <div className="d-flex justify-content-between align-items-baseline mb-3">
                        <h5 className="mb-0">Cohortes vigentes</h5>
                        <Link to="/cohortes" className="small">
                            Ver todas
                        </Link>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-hover tabla-compacta align-middle">
                            <thead className="table-light">
                                <tr>
                                    <th>Cohorte</th>
                                    <th>Programa</th>
                                    <th>Inicio</th>
                                    <th className="text-center">Grupos</th>
                                    <th>Estado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {datos.cohortes_vigentes.map((cohorte) => (
                                    <tr key={cohorte.id}>
                                        <td>
                                            <Link to={`/cohortes/${cohorte.id}`}>{cohorte.nombre}</Link>
                                        </td>
                                        <td className="small">{cohorte.programa}</td>
                                        <td className="small text-nowrap">{cohorte.fecha_inicio}</td>
                                        <td className="text-center">{cohorte.grupos}</td>
                                        <td>
                                            <span className={`badge text-bg-${cohorte.estado.color}`}>{cohorte.estado.etiqueta}</span>
                                        </td>
                                    </tr>
                                ))}
                                {datos.cohortes_vigentes.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="text-center text-secondary py-4">
                                            No hay cohortes vigentes.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="col-xl-4">
                    <h5 className="mb-3">Grupos por estado</h5>
                    <table className="table tabla-compacta mb-4">
                        <tbody>
                            {datos.grupos_por_estado.map((estado) => (
                                <tr key={estado.etiqueta}>
                                    <td>
                                        <span className={`badge text-bg-${estado.color} me-2`}>&nbsp;</span>
                                        {estado.etiqueta}
                                    </td>
                                    <td className="text-end fw-semibold">{estado.total}</td>
                                </tr>
                            ))}
                            {datos.grupos_por_estado.length === 0 && (
                                <tr>
                                    <td className="text-secondary">Todavía no hay grupos.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>

                    <div className="d-flex justify-content-between align-items-baseline mb-2">
                        <h5 className="mb-0">Actividad reciente</h5>
                        <Link to="/matriculas" className="small">
                            Ver todas
                        </Link>
                    </div>
                    <ul className="list-unstyled mb-0 bg-white border px-3">
                        {datos.ultimas_matriculas.map((matricula, indice) => (
                            <li key={matricula.id} className={`d-flex gap-3 py-3 ${indice === datos.ultimas_matriculas.length - 1 ? '' : 'border-bottom'}`}>
                                <span className="avatar flex-shrink-0">{matricula.iniciales}</span>
                                <div className="small">
                                    <div>
                                        <strong>{matricula.estudiante}</strong> se inscribió en {matricula.modulo}
                                    </div>
                                    <div className="text-secondary">
                                        {matricula.hace} &middot; {matricula.origen}
                                    </div>
                                </div>
                            </li>
                        ))}
                        {datos.ultimas_matriculas.length === 0 && <li className="text-secondary py-3">Sin inscripciones todavía.</li>}
                    </ul>
                </div>
            </div>
        </>
    );
}
