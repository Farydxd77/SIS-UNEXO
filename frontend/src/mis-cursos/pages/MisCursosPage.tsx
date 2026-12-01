import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { cursosApi, fechaDmy } from '@/mis-cursos/api';
import { CursoImagen } from '@/mis-cursos/components/CursoImagen';
import { TarjetaMiCurso, urlDelCurso } from '@/mis-cursos/components/TarjetaMiCurso';
import type { FiltroMomento } from '@/mis-cursos/tipos';
import { useConsulta } from '@/shared/hooks/useConsulta';

const FILTROS: Record<FiltroMomento, string> = {
    todos: 'Todos',
    'en-progreso': 'En progreso',
    futuros: 'Futuros',
    pasados: 'Pasados',
};

function enlace(filtro: FiltroMomento, vista: string, buscar: string): string {
    const consulta = new URLSearchParams({ filtro, vista });
    if (buscar !== '') {
        consulta.set('buscar', buscar);
    }

    return `/mis-cursos?${consulta.toString()}`;
}

/** "Mis cursos" como en Moodle 4: lo que cursa y lo que imparte, en progreso / futuros / pasados. */
export function MisCursosPage() {
    const [parametros, setParametros] = useSearchParams();
    const filtro: FiltroMomento = (parametros.get('filtro') ?? '') in FILTROS ? (parametros.get('filtro') as FiltroMomento) : 'todos';
    const vista = parametros.get('vista') === 'lista' ? 'lista' : 'tarjetas';
    const buscar = (parametros.get('buscar') ?? '').trim();
    const [texto, setTexto] = useState(buscar);

    useEffect(() => setTexto(buscar), [buscar]);

    const { datos, cargando, error } = useConsulta('mis-cursos.lista', () => cursosApi.misCursos(filtro, buscar), [filtro, buscar]);

    const cursos = useMemo(
        () => (datos ? [...datos.cursando, ...datos.impartiendo].sort((a, b) => (a.grupo.fecha_inicio ?? '').localeCompare(b.grupo.fecha_inicio ?? '')) : []),
        [datos],
    );

    const alBuscar = (evento: FormEvent) => {
        evento.preventDefault();
        const consulta = new URLSearchParams({ vista, filtro });
        if (texto.trim() !== '') {
            consulta.set('buscar', texto.trim());
        }
        setParametros(consulta);
    };

    return (
        <>
            <div className="encabezado-pagina">
                <div>
                    <div className="antetitulo">Mi espacio</div>
                    <h2 className="text-unexo mb-1">Mis cursos</h2>
                    <p className="text-secondary mb-0">Todo lo que cursas y lo que impartes, en un solo lugar.</p>
                </div>
            </div>

            <div className="card">
                <div className="card-body">
                    <h5 className="mb-3">Vista general de curso</h5>

                    {/* Controles como los del bloque de Moodle: filtro, busqueda y vista. */}
                    <form onSubmit={alBuscar} className="d-flex flex-wrap gap-2 align-items-center mb-4">
                        <div className="dropdown">
                            <button className="btn btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                                {FILTROS[filtro]}
                            </button>
                            <ul className="dropdown-menu">
                                {(Object.keys(FILTROS) as FiltroMomento[]).map((clave) => (
                                    <li key={clave}>
                                        <Link className={`dropdown-item ${filtro === clave ? 'active' : ''}`} to={enlace(clave, vista, buscar)}>
                                            {FILTROS[clave]}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div className="input-group" style={{ maxWidth: '280px' }}>
                            <span className="input-group-text bg-white">
                                <i className="bi bi-search" />
                            </span>
                            <input type="search" name="buscar" value={texto} onChange={(e) => setTexto(e.target.value)} className="form-control" placeholder="Buscar" maxLength={100} />
                        </div>
                        <div className="dropdown ms-auto">
                            <button className="btn btn-outline-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                                <i className={`bi ${vista === 'lista' ? 'bi-list-ul' : 'bi-grid'} me-1`} />
                                {vista === 'lista' ? 'Lista' : 'Tarjeta'}
                            </button>
                            <ul className="dropdown-menu dropdown-menu-end">
                                <li>
                                    <Link className={`dropdown-item ${vista === 'tarjetas' ? 'active' : ''}`} to={enlace(filtro, 'tarjetas', buscar)}>
                                        <i className="bi bi-grid me-2" />
                                        Tarjeta
                                    </Link>
                                </li>
                                <li>
                                    <Link className={`dropdown-item ${vista === 'lista' ? 'active' : ''}`} to={enlace(filtro, 'lista', buscar)}>
                                        <i className="bi bi-list-ul me-2" />
                                        Lista
                                    </Link>
                                </li>
                            </ul>
                        </div>
                    </form>

                    {error && <Alerta tipo="peligro">{error}</Alerta>}

                    {cargando && !datos ? (
                        <Cargando />
                    ) : !error && cursos.length === 0 ? (
                        <div className="text-center text-secondary py-5">
                            <i className="bi bi-journal-x fs-1 d-block mb-2" />
                            No hay cursos {filtro === 'todos' ? '' : `en "${FILTROS[filtro].toLowerCase()}"`}
                            {buscar !== '' ? ` que coincidan con "${buscar}"` : ''}.
                        </div>
                    ) : vista === 'tarjetas' ? (
                        <div className="row g-4">
                            {cursos.map((curso) => (
                                <div key={`${curso.grupo.id}-${curso.matricula?.id ?? 'docente'}`} className="col-sm-6 col-lg-4 col-xxl-3">
                                    <TarjetaMiCurso curso={curso} />
                                </div>
                            ))}
                        </div>
                    ) : (
                        <ul className="list-group list-group-flush border-top">
                            {cursos.map((curso) => {
                                const { grupo } = curso;
                                const url = urlDelCurso(curso);
                                const horario = grupo.horarios.join(', ');

                                return (
                                    <li key={`${grupo.id}-${curso.matricula?.id ?? 'docente'}`} className="list-group-item d-flex align-items-center gap-3 py-3 px-0">
                                        <CursoImagen semilla={grupo.modulo_id} alto={64} ancho={96} className="rounded-2 flex-shrink-0" />
                                        <div className="flex-grow-1 min-w-0">
                                            <div className="curso-categoria">{curso.categoria}</div>
                                            {url ? (
                                                <Link to={url} className="curso-nombre">
                                                    {grupo.modulo}
                                                </Link>
                                            ) : (
                                                <span className="curso-nombre">{grupo.modulo}</span>
                                            )}
                                            <div className="small text-secondary">
                                                {fechaDmy(grupo.fecha_inicio)} - {fechaDmy(grupo.fecha_fin)}
                                                {horario && <> &middot; {horario}</>}
                                            </div>
                                        </div>
                                        <div className="text-end small" style={{ width: '140px' }}>
                                            <div className="progress mb-1" style={{ height: '.35rem' }}>
                                                <div className="progress-bar" style={{ width: `${curso.progreso}%`, background: 'var(--unexo)' }} />
                                            </div>
                                            <strong>{curso.progreso}%</strong> completado
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </>
    );
}
