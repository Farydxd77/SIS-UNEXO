import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Cargando } from '@/components';
import { fechaDmy } from '@/mis-cursos/api';
import { CursoImagen } from '@/mis-cursos/components/CursoImagen';
import { ofertaApi } from '@/oferta/api';
import { useConsulta } from '@/shared/hooks/useConsulta';

type Filtro = 'todo' | 'programa' | 'modulo';

/** Como number_format($monto, 2) de PHP: 1,234.50 */
function bolivianos(monto: number): string {
    return monto.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Como Str::limit($texto, 120). */
function limitar(texto: string | null, largo = 120): string {
    if (!texto) {
        return '';
    }

    return texto.length <= largo ? texto : `${texto.slice(0, largo).trimEnd()}...`;
}

/** Oferta academica (oferta/index): programas completos y modulos sueltos con inscripciones abiertas. */
export function OfertaPage() {
    const { datos, cargando, error } = useConsulta('oferta', () => ofertaApi.obtener(), []);
    const { tienePermiso } = useAuth();
    const [consulta] = useSearchParams();
    // El estudiante puede inscribirse y pagar en linea desde aqui.
    const puedeInscribirse = tienePermiso('pagos.propios');
    const [filtro, setFiltro] = useState<Filtro>('todo');
    const [buscar, setBuscar] = useState('');

    const texto = buscar.trim().toLowerCase();
    const programas = (datos?.programas ?? []).filter((p) => `${p.nombre} ${p.codigo} ${p.modulos.map((m) => m.nombre).join(' ')}`.toLowerCase().includes(texto));
    const modulos = (datos?.modulos ?? []).filter((m) => `${m.nombre} ${m.codigo}`.toLowerCase().includes(texto));
    const verProgramas = filtro !== 'modulo' && (texto === '' || programas.length > 0);
    const verModulos = filtro !== 'programa' && (texto === '' || modulos.length > 0);
    const visibles = (filtro !== 'modulo' ? programas.length : 0) + (filtro !== 'programa' ? modulos.length : 0);

    const pestanas: { clave: Filtro; icono: string | null; texto: string; cantidad: number }[] = [
        { clave: 'todo', icono: null, texto: 'Todo', cantidad: (datos?.programas.length ?? 0) + (datos?.modulos.length ?? 0) },
        { clave: 'programa', icono: 'bi-mortarboard', texto: 'Programas', cantidad: datos?.programas.length ?? 0 },
        { clave: 'modulo', icono: 'bi-puzzle', texto: 'Módulos sueltos', cantidad: datos?.modulos.length ?? 0 },
    ];

    return (
        <>
            <div className="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-3">
                <div>
                    <h2 className="text-unexo mb-1">Oferta académica</h2>
                    <p className="text-secondary mb-0">
                        Programas completos y módulos sueltos con inscripciones abiertas.{' '}
                        {puedeInscribirse ? 'Elige un curso, toca "Inscribirme" y paga en línea.' : 'Para inscribirte, contacta con UNEXO.'}
                    </p>
                </div>
                <div className="input-group" style={{ maxWidth: '320px' }}>
                    <span className="input-group-text bg-white">
                        <i className="bi bi-search" />
                    </span>
                    <input type="search" id="buscar-curso" className="form-control" placeholder="Buscar curso..." value={buscar} onChange={(e) => setBuscar(e.target.value)} />
                </div>
            </div>

            {/* Filtro como el de "Mis cursos" de Moodle. */}
            <ul className="nav nav-pills mb-4 gap-1" id="filtro-oferta">
                {pestanas.map((pestana) => (
                    <li key={pestana.clave} className="nav-item">
                        <button type="button" className={`nav-link ${filtro === pestana.clave ? 'active' : ''}`} onClick={() => setFiltro(pestana.clave)}>
                            {pestana.icono && <i className={`bi ${pestana.icono} me-1`} />}
                            {pestana.texto} <span className="badge text-bg-light border ms-1">{pestana.cantidad}</span>
                        </button>
                    </li>
                ))}
            </ul>

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {consulta.get('pago') === 'cancelado' && (
                <Alerta tipo="aviso" cerrable>
                    Cancelaste el pago en Stripe: no se hizo ningún cobro ni inscripción. Puedes intentarlo de nuevo cuando quieras.
                </Alerta>
            )}

            {cargando && !datos ? (
                <Cargando />
            ) : (
                datos && (
                    <>
                        <section className={`seccion-oferta mb-5 ${verProgramas ? '' : 'd-none'}`}>
                            <h5 className="mb-3">
                                <i className="bi bi-mortarboard me-2" />
                                Programas completos
                            </h5>
                            <div className="row g-4">
                                {programas.map((programa) => (
                                    <div key={programa.id} className="col-sm-6 col-lg-4 col-xxl-3 tarjeta-oferta">
                                        <div className="card curso-tarjeta h-100">
                                            <CursoImagen semilla={programa.id} alto={120} />
                                            <div className="card-body d-flex flex-column">
                                                <div className="curso-categoria mb-1">
                                                    Programa &middot; {programa.modulos.length} módulos &middot; {programa.horas} h
                                                </div>
                                                <h6 className="curso-nombre fs-6 mb-2">{programa.nombre}</h6>
                                                <p className="small text-secondary mb-3">{limitar(programa.descripcion)}</p>

                                                <button
                                                    className="btn btn-sm btn-outline-secondary mb-2 text-start d-flex justify-content-between align-items-center"
                                                    type="button"
                                                    data-bs-toggle="collapse"
                                                    data-bs-target={`#modulos-${programa.id}`}
                                                >
                                                    <span>
                                                        <i className="bi bi-list-ol me-1" />
                                                        Ver módulos
                                                    </span>
                                                    <i className="bi bi-chevron-down" />
                                                </button>
                                                <div className="collapse" id={`modulos-${programa.id}`}>
                                                    <ol className="small ps-3 mb-2">
                                                        {programa.modulos.map((modulo, posicion) => (
                                                            <li key={posicion} className="mb-1">
                                                                {modulo.nombre} <span className="text-secondary">({modulo.horas} h)</span>
                                                            </li>
                                                        ))}
                                                    </ol>
                                                </div>

                                                <div className="small mt-auto pt-2">
                                                    {programa.proxima_cohorte ? (
                                                        <>
                                                            <i className="bi bi-calendar-event text-success me-1" />
                                                            Próxima cohorte: <strong>{fechaDmy(programa.proxima_cohorte)}</strong>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <i className="bi bi-calendar-x text-secondary me-1" />
                                                            <span className="text-secondary">Proximamente nuevas fechas</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="card-footer bg-white d-flex justify-content-between align-items-center">
                                                <span className="small text-secondary">Al contado</span>
                                                <span className="fw-bold text-unexo">Bs {bolivianos(programa.precio_contado)}</span>
                                            </div>
                                            {puedeInscribirse && programa.cohortes.length > 0 && (
                                                <div className="card-footer bg-white border-0 pt-0">
                                                    <Link to={`/oferta/inscribirme?tipo=programa&id=${programa.id}`} className="btn btn-primary btn-sm w-100">
                                                        <i className="bi bi-cart-check me-1" />
                                                        Inscribirme
                                                    </Link>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {datos.programas.length === 0 && <div className="col-12 text-secondary">No hay programas abiertos en este momento.</div>}
                            </div>
                        </section>

                        <section className={`seccion-oferta mb-4 ${verModulos ? '' : 'd-none'}`}>
                            <h5 className="mb-3">
                                <i className="bi bi-puzzle me-2" />
                                Módulos sueltos
                            </h5>
                            <div className="row g-4">
                                {modulos.map((modulo) => (
                                    <div key={modulo.id} className="col-sm-6 col-lg-4 col-xxl-3 tarjeta-oferta">
                                        <div className="card curso-tarjeta h-100">
                                            <CursoImagen semilla={modulo.id} alto={120} />
                                            <div className="card-body d-flex flex-column">
                                                <div className="curso-categoria mb-1">
                                                    Módulo &middot; {modulo.codigo} &middot; {modulo.horas} h
                                                </div>
                                                <h6 className="curso-nombre fs-6 mb-2">{modulo.nombre}</h6>
                                                {modulo.grupos.length > 0 && (
                                                    <div className="small text-success mb-2">
                                                        <i className="bi bi-circle-fill me-1" style={{ fontSize: '.5rem', verticalAlign: 'middle' }} />
                                                        Inscripciones abiertas
                                                    </div>
                                                )}
                                                <div className="small text-secondary mb-3">
                                                    <i className="bi bi-check2-circle me-1" />
                                                    Requisitos: {modulo.requisitos || 'Ninguno'}
                                                </div>

                                                <div className="small mt-auto">
                                                    {modulo.grupos.length === 0 ? (
                                                        <>
                                                            <i className="bi bi-calendar-x text-secondary me-1" />
                                                            <span className="text-secondary">Sin convocatoria abierta</span>
                                                        </>
                                                    ) : (
                                                        modulo.grupos.slice(0, 2).map((grupo) => (
                                                            <div key={grupo.id} className="d-flex gap-2 mb-1">
                                                                <i className="bi bi-calendar-event text-success" />
                                                                <span>
                                                                    Desde <strong>{fechaDmy(grupo.fecha_inicio)}</strong>
                                                                    <span className="d-block text-secondary">{grupo.horario || 'Horario por definir'}</span>
                                                                </span>
                                                            </div>
                                                        ))
                                                    )}
                                                </div>
                                            </div>
                                            <div className="card-footer bg-white d-flex justify-content-between align-items-center">
                                                <span className="small text-secondary">Precio</span>
                                                <span className="fw-bold text-unexo">Bs {bolivianos(modulo.precio)}</span>
                                            </div>
                                            {puedeInscribirse && modulo.grupos.length > 0 && (
                                                <div className="card-footer bg-white border-0 pt-0">
                                                    <Link to={`/oferta/inscribirme?tipo=modulo&id=${modulo.id}`} className="btn btn-primary btn-sm w-100">
                                                        <i className="bi bi-cart-check me-1" />
                                                        Inscribirme
                                                    </Link>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {datos.modulos.length === 0 && <div className="col-12 text-secondary">No hay módulos abiertos.</div>}
                            </div>
                        </section>

                        <p className={`text-center text-secondary py-5 ${visibles > 0 || texto === '' ? 'd-none' : ''}`} id="sin-resultados">
                            <i className="bi bi-search fs-2 d-block mb-2" />
                            No hay cursos que coincidan con tu búsqueda.
                        </p>
                    </>
                )
            )}
        </>
    );
}
