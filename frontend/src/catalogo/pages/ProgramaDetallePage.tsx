import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { programasApi } from '../api';
import { SiguientePaso } from '../components/SiguientePaso';
import { TarjetaEstadoComercial } from '../components/TarjetaEstadoComercial';
import type { Programa } from '../tipos';
import { useCambioEstado } from '../useCambioEstado';
import { formatoMonto } from '../utilidades';

/** Ficha del programa (programas/show): sus modulos en orden, su estado y sus cohortes. */
export function ProgramaDetallePage() {
    const id = Number(useParams().id);
    const consulta = useConsulta('programas.detalle', () => programasApi.obtener(id), [id]);
    const [actualizado, setActualizado] = useState<Programa | null>(null);
    const programa = actualizado?.id === id ? actualizado : consulta.datos;
    const { enviando, cambiarEstado } = useCambioEstado((destino) => programasApi.cambiarEstado(id, destino), setActualizado);

    if (consulta.cargando && !programa) {
        return <Cargando />;
    }

    if (consulta.error || !programa) {
        return <Alerta tipo="peligro">{consulta.error ?? 'No encontramos el programa.'}</Alerta>;
    }

    const modulos = programa.modulos ?? [];
    const cohortes = programa.cohortes ?? [];
    const completa = modulos.length >= programa.cantidad_modulos;

    return (
        <>
            <div className="d-flex justify-content-between align-items-start mb-3">
                <div>
                    <h2 className="text-unexo mb-0">
                        {programa.codigo} &middot; {programa.nombre}
                    </h2>
                    <span className={`badge text-bg-${programa.estado_color}`}>{programa.estado_etiqueta}</span>
                    <span className="text-secondary ms-2">Bs {formatoMonto(programa.precio_contado)} al contado</span>
                </div>
                <div className="d-flex gap-2">
                    <Link to={`/programas/${programa.id}/editar`} className="btn btn-outline-primary">
                        <i className="bi bi-pencil me-1" />
                        Editar datos y módulos
                    </Link>
                    <Link to="/programas" className="btn btn-outline-secondary">
                        Volver
                    </Link>
                </div>
            </div>

            <SiguientePaso programa={programa} enviando={enviando} alAbrir={() => cambiarEstado('abierto')} />

            <div className="row g-3">
                <div className="col-lg-7">
                    <div className="card shadow-sm mb-3">
                        <div className="card-header bg-white fw-semibold">Descripción</div>
                        <div className="card-body">
                            <p className="mb-0">{programa.descripcion ?? 'Sin descripción.'}</p>
                        </div>
                    </div>

                    <div className="card shadow-sm">
                        <div className="card-header bg-white fw-semibold d-flex justify-content-between">
                            <span>Módulos, en orden</span>
                            <span className={`badge text-bg-${completa ? 'success' : 'warning'}`}>
                                {modulos.length} de {programa.cantidad_modulos} módulos asignados
                            </span>
                        </div>
                        <ol className="list-group list-group-flush list-group-numbered">
                            {modulos.length > 0 ? (
                                modulos.map((modulo) => (
                                    <li key={modulo.id} className="list-group-item d-flex justify-content-between align-items-center">
                                        <span>
                                            <Link to={`/modulos/${modulo.id}`}>{modulo.codigo}</Link> {modulo.nombre}{' '}
                                            <span className="small text-secondary">({modulo.horas}h)</span>
                                        </span>
                                        <span className="small text-secondary">Bs {formatoMonto(modulo.precio)}</span>
                                    </li>
                                ))
                            ) : (
                                <li className="list-group-item text-secondary">
                                    Sin módulos asignados. <Link to={`/programas/${programa.id}/editar`}>Agregar módulos</Link>.
                                </li>
                            )}
                        </ol>
                    </div>
                </div>

                <div className="col-lg-5">
                    <TarjetaEstadoComercial etiqueta={programa.estado_etiqueta} transiciones={programa.transiciones} enviando={enviando} alCambiar={cambiarEstado} />

                    <div className="card shadow-sm">
                        <div className="card-header bg-white fw-semibold">Cohortes ({cohortes.length})</div>
                        <ul className="list-group list-group-flush">
                            {cohortes.length > 0 ? (
                                cohortes.map((cohorte) => (
                                    <li key={cohorte.id} className="list-group-item">
                                        <div className="d-flex justify-content-between">
                                            <strong>{cohorte.nombre}</strong>
                                            <span className={`badge text-bg-${cohorte.estado_color}`}>{cohorte.estado_etiqueta}</span>
                                        </div>
                                        <div className="small text-secondary">
                                            Desde {cohorte.fecha_inicio} &middot; {cohorte.grupos_count} grupo(s)
                                        </div>
                                    </li>
                                ))
                            ) : (
                                <li className="list-group-item text-secondary small">
                                    Este programa no tiene cohortes todavía.
                                    {programa.estado_comercial !== 'borrador' && (
                                        <>
                                            {' '}
                                            <Link to={`/cohortes/nueva?programa=${programa.id}`}>Crear una</Link>.
                                        </>
                                    )}
                                </li>
                            )}
                        </ul>
                    </div>
                </div>
            </div>
        </>
    );
}
