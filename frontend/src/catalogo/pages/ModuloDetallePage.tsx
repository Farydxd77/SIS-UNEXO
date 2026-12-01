import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { modulosApi } from '../api';
import { TarjetaEstadoComercial } from '../components/TarjetaEstadoComercial';
import type { Modulo } from '../tipos';
import { useCambioEstado } from '../useCambioEstado';
import { formatoMonto } from '../utilidades';

/** Detalle del modulo (modulos/show): en que programas esta y que grupos se abrieron de el. */
export function ModuloDetallePage() {
    const id = Number(useParams().id);
    const consulta = useConsulta('modulos.detalle', () => modulosApi.obtener(id), [id]);
    const [actualizado, setActualizado] = useState<Modulo | null>(null);
    const modulo = actualizado?.id === id ? actualizado : consulta.datos;
    const { enviando, cambiarEstado } = useCambioEstado((destino) => modulosApi.cambiarEstado(id, destino), setActualizado);

    if (consulta.cargando && !modulo) {
        return <Cargando />;
    }

    if (consulta.error || !modulo) {
        return <Alerta tipo="peligro">{consulta.error ?? 'No encontramos el módulo.'}</Alerta>;
    }

    const programas = modulo.programas ?? [];
    const grupos = modulo.grupos ?? [];

    return (
        <>
            <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                    <h2 className="text-unexo mb-0">
                        {modulo.codigo} &middot; {modulo.nombre}
                    </h2>
                    <span className={`badge text-bg-${modulo.estado_color}`}>{modulo.estado_etiqueta}</span>
                    <span className="text-secondary ms-2">
                        {modulo.horas} horas &middot; Bs {formatoMonto(modulo.precio)}
                    </span>
                </div>
                <div className="d-flex gap-2">
                    <Link to={`/modulos/${modulo.id}/editar`} className="btn btn-outline-primary">
                        Editar
                    </Link>
                    <Link to="/modulos" className="btn btn-outline-secondary">
                        Volver
                    </Link>
                </div>
            </div>

            <div className="row g-3">
                <div className="col-lg-7">
                    <div className="card shadow-sm mb-3">
                        <div className="card-header bg-white fw-semibold">Descripción y requisitos</div>
                        <div className="card-body">
                            <p>{modulo.descripcion ?? 'Sin descripción.'}</p>
                            <hr />
                            <div className="small text-secondary mb-1">Requisitos (informativos, no bloquean la matrícula)</div>
                            <p className="mb-0">{modulo.requisitos ?? '--'}</p>
                        </div>
                    </div>

                    <div className="card shadow-sm">
                        <div className="card-header bg-white fw-semibold">Temario</div>
                        <div className="card-body">
                            {modulo.temario ? (
                                <pre className="mb-0 small" style={{ whiteSpace: 'pre-wrap' }}>
                                    {modulo.temario}
                                </pre>
                            ) : (
                                <span className="text-secondary">Sin temario cargado.</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="col-lg-5">
                    <TarjetaEstadoComercial
                        etiqueta={modulo.estado_etiqueta}
                        complemento=". Transiciones posibles desde aquí:"
                        transiciones={modulo.transiciones}
                        enviando={enviando}
                        alCambiar={cambiarEstado}
                    />

                    <div className="card shadow-sm mb-3">
                        <div className="card-header bg-white fw-semibold">En que programas esta ({programas.length})</div>
                        <ul className="list-group list-group-flush">
                            {programas.length > 0 ? (
                                programas.map((programa) => (
                                    <li key={programa.id} className="list-group-item d-flex justify-content-between align-items-center">
                                        <span>
                                            <Link to={`/programas/${programa.id}`}>{programa.codigo}</Link>{' '}
                                            <span className="text-secondary small">{programa.nombre}</span>
                                        </span>
                                        <span className="badge text-bg-light border">posición {programa.orden}</span>
                                    </li>
                                ))
                            ) : (
                                <li className="list-group-item text-secondary small">No está en ningún programa.</li>
                            )}
                        </ul>
                    </div>

                    <div className="card shadow-sm">
                        <div className="card-header bg-white fw-semibold">Grupos abiertos de este módulo ({grupos.length})</div>
                        <ul className="list-group list-group-flush">
                            {grupos.length > 0 ? (
                                grupos.map((grupo) => (
                                    <li key={grupo.id} className="list-group-item">
                                        <div className="d-flex justify-content-between">
                                            <strong>Versión {grupo.version}</strong>
                                            <span className={`badge text-bg-${grupo.estado_color}`}>{grupo.estado_etiqueta}</span>
                                        </div>
                                        <div className="small text-secondary">
                                            {grupo.fecha_inicio} al {grupo.fecha_fin} &middot; {grupo.docente ?? 'sin docente'} &middot; {grupo.horario || 'sin horario'}
                                        </div>
                                    </li>
                                ))
                            ) : (
                                <li className="list-group-item text-secondary small">Nunca se ha abierto un grupo de este módulo.</li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>
        </>
    );
}
