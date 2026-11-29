import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alerta, Boton, Cargando, Paginacion, Tabla, type Columna } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { formatearMoneda } from '@/lib/formato';
import { programasApi } from '../api';
import type { FiltrosCatalogo as Filtros, Programa } from '../tipos';
import { FiltrosCatalogo } from './FiltrosCatalogo';
import { FormularioPrograma } from './FormularioPrograma';
import { InsigniaEstado } from './InsigniaEstado';

export function PestanaProgramas() {
    const navegar = useNavigate();
    const [filtros, setFiltros] = useState<Filtros>({ buscar: '', estado: '', page: 1 });
    const [editando, setEditando] = useState<Programa | null>(null);
    const [creando, setCreando] = useState(false);
    const [aviso, setAviso] = useState<string | null>(null);
    const { datos, cargando, error, recargar } = useConsulta(() => programasApi.listar(filtros), [filtros]);

    const cerrar = () => {
        setCreando(false);
        setEditando(null);
    };

    const columnas: Columna<Programa>[] = [
        { titulo: 'Código', celda: (p) => <span className="font-mono font-semibold">{p.codigo}</span> },
        {
            titulo: 'Nombre',
            celda: (p) => (
                <Link to={`/catalogo/programas/${p.id}`} className="font-semibold text-primario hover:underline">
                    {p.nombre}
                </Link>
            ),
        },
        { titulo: 'Módulos', celda: (p) => `${p.modulos_count ?? 0} de ${p.cantidad_modulos}`, className: 'text-center' },
        { titulo: 'Cohortes', celda: (p) => p.cohortes_count ?? 0, className: 'text-center' },
        { titulo: 'Precio', celda: (p) => (p.precio_contado === null ? '—' : formatearMoneda(p.precio_contado)), className: 'text-right' },
        { titulo: 'Estado', celda: (p) => <InsigniaEstado estado={p.estado_comercial} etiqueta={p.estado_etiqueta} /> },
        {
            titulo: 'Acciones',
            className: 'text-right',
            celda: (p) => (
                <div className="flex justify-end gap-2">
                    <Boton variante="secundario" className="px-3 py-1 text-sm" onClick={() => setEditando(p)} aria-label={`Editar ${p.nombre}`}>
                        Editar
                    </Boton>
                    <Boton variante="fantasma" className="px-3 py-1 text-sm" onClick={() => navegar(`/catalogo/programas/${p.id}`)} aria-label={`Ver módulos de ${p.nombre}`}>
                        Módulos
                    </Boton>
                </div>
            ),
        },
    ];

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-texto-suave">Un programa agrupa varios módulos en orden. Ábrelo cuando su estructura esté completa.</p>
                <Boton onClick={() => setCreando(true)}>+ Nuevo programa</Boton>
            </div>

            {aviso && <div className="mb-4"><Alerta tipo="exito">{aviso}</Alerta></div>}

            <FiltrosCatalogo filtros={filtros} alCambiar={setFiltros} placeholder="Código o nombre del programa" />

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {cargando && !datos ? (
                <Cargando />
            ) : (
                datos && (
                    <div aria-busy={cargando}>
                        <Tabla columnas={columnas} filas={datos.data} clave={(p) => p.id} vacio="No hay programas que coincidan con la búsqueda." />
                        <Paginacion meta={datos.meta} alCambiar={(page) => setFiltros({ ...filtros, page })} />
                    </div>
                )
            )}

            <FormularioPrograma
                abierto={creando || editando !== null}
                programa={editando}
                alCerrar={cerrar}
                alGuardar={(programa, mensaje) => {
                    const eraNuevo = creando;
                    cerrar();
                    if (eraNuevo) {
                        navegar(`/catalogo/programas/${programa.id}`, { state: { aviso: mensaje } });
                        return;
                    }
                    setAviso(mensaje);
                    recargar();
                }}
            />
        </div>
    );
}
