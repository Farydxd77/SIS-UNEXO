import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alerta, Boton, Cargando, Paginacion, Tabla, type Columna } from '@/components';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { formatearMoneda } from '@/lib/formato';
import { modulosApi } from '../api';
import type { FiltrosCatalogo as Filtros, Modulo } from '../tipos';
import { FiltrosCatalogo } from './FiltrosCatalogo';
import { FormularioModulo } from './FormularioModulo';
import { InsigniaEstado } from './InsigniaEstado';

export function PestanaModulos() {
    const [filtros, setFiltros] = useState<Filtros>({ buscar: '', estado: '', page: 1 });
    const [editando, setEditando] = useState<Modulo | null>(null);
    const [creando, setCreando] = useState(false);
    const [aviso, setAviso] = useState<string | null>(null);
    const { datos, cargando, error, recargar } = useConsulta(() => modulosApi.listar(filtros), [filtros]);

    const cerrar = () => {
        setCreando(false);
        setEditando(null);
    };

    const columnas: Columna<Modulo>[] = [
        { titulo: 'Código', celda: (m) => <span className="font-mono font-semibold">{m.codigo}</span> },
        {
            titulo: 'Nombre',
            celda: (m) => (
                <Link to={`/catalogo/modulos/${m.id}`} className="font-semibold text-primario hover:underline">
                    {m.nombre}
                </Link>
            ),
        },
        { titulo: 'Horas', celda: (m) => m.horas, className: 'text-center' },
        { titulo: 'Precio', celda: (m) => (m.precio === null ? '—' : formatearMoneda(m.precio)), className: 'text-right' },
        { titulo: 'Programas', celda: (m) => m.programas_count ?? 0, className: 'text-center' },
        { titulo: 'Grupos', celda: (m) => m.grupos_count ?? 0, className: 'text-center' },
        { titulo: 'Estado', celda: (m) => <InsigniaEstado estado={m.estado_comercial} etiqueta={m.estado_etiqueta} /> },
        {
            titulo: 'Acciones',
            className: 'text-right',
            celda: (m) => (
                <Boton variante="secundario" className="px-3 py-1 text-sm" onClick={() => setEditando(m)} aria-label={`Editar ${m.nombre}`}>
                    Editar
                </Boton>
            ),
        },
    ];

    return (
        <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-texto-suave">El módulo es la unidad mínima de enseñanza. Para abrirlo necesita horas y precio.</p>
                <Boton onClick={() => setCreando(true)}>+ Nuevo módulo</Boton>
            </div>

            {aviso && <div className="mb-4"><Alerta tipo="exito">{aviso}</Alerta></div>}

            <FiltrosCatalogo filtros={filtros} alCambiar={setFiltros} placeholder="Código o nombre del módulo" />

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {cargando && !datos ? (
                <Cargando />
            ) : (
                datos && (
                    <div aria-busy={cargando}>
                        <Tabla columnas={columnas} filas={datos.data} clave={(m) => m.id} vacio="No hay módulos que coincidan con la búsqueda." />
                        <Paginacion meta={datos.meta} alCambiar={(page) => setFiltros({ ...filtros, page })} />
                    </div>
                )
            )}

            <FormularioModulo
                abierto={creando || editando !== null}
                modulo={editando}
                alCerrar={cerrar}
                alGuardar={(_modulo, mensaje) => {
                    cerrar();
                    setAviso(mensaje);
                    recargar();
                }}
            />
        </div>
    );
}
