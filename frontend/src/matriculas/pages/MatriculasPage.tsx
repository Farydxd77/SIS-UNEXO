import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alerta, Boton, Campo, Cargando, Insignia, Paginacion, Selector, Tabla, type Columna } from '@/components';
import { matriculasApi } from '@/matriculas/api';
import { FormularioInscripcion } from '@/matriculas/components/FormularioInscripcion';
import { ModalAccionMatricula } from '@/matriculas/components/ModalAccionMatricula';
import type { AccionMatricula, EstadoMatricula, FiltrosMatriculas, MatriculaGestion, ResultadoInscripcion } from '@/matriculas/tipos';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';

const TONOS: Record<EstadoMatricula, 'aviso' | 'exito' | 'neutro' | 'primario' | 'peligro'> = {
    reservada: 'aviso',
    activa: 'exito',
    retirada: 'neutro',
    finalizada: 'primario',
    anulada: 'peligro',
};

const ACCIONES: { accion: AccionMatricula; texto: string; variante: 'secundario' | 'peligro' }[] = [
    { accion: 'activar', texto: 'Activar', variante: 'secundario' },
    { accion: 'retirar', texto: 'Retirar', variante: 'secundario' },
    { accion: 'reubicar', texto: 'Reubicar', variante: 'secundario' },
    { accion: 'anular', texto: 'Anular', variante: 'peligro' },
];

const SIN_FILTROS: FiltrosMatriculas = { buscar: '', estado: '', grupo_id: '', page: 1 };

export function MatriculasPage() {
    const [filtros, setFiltros] = useState<FiltrosMatriculas>(SIN_FILTROS);
    const [busqueda, setBusqueda] = useState('');
    const [inscribiendo, setInscribiendo] = useState(false);
    const [pendiente, setPendiente] = useState<{ accion: AccionMatricula; matricula: MatriculaGestion } | null>(null);
    const [aviso, setAviso] = useState<{ mensaje: string; password?: string | null } | null>(null);

    const { datos, cargando, error, recargar } = useConsulta(() => matriculasApi.listar(filtros), [filtros]);
    const { datos: opciones } = useConsulta(() => matriculasApi.opciones(), []);

    const filtrar = (cambios: Partial<FiltrosMatriculas>) => setFiltros((f) => ({ ...f, ...cambios, page: cambios.page ?? 1 }));

    const alBuscar = (evento: FormEvent) => {
        evento.preventDefault();
        filtrar({ buscar: busqueda.trim() });
    };

    const alInscribir = (resultado: ResultadoInscripcion) => {
        setInscribiendo(false);
        setAviso({ mensaje: resultado.message, password: resultado.password_temporal });
        setBusqueda(resultado.estudiante.documento);
        filtrar({ buscar: resultado.estudiante.documento, estado: '', grupo_id: '' });
    };

    const alCompletar = (mensaje: string) => {
        setPendiente(null);
        setAviso({ mensaje });
        recargar();
    };

    const columnas: Columna<MatriculaGestion>[] = [
        {
            titulo: 'Estudiante',
            celda: (m) => (
                <div>
                    <p className="font-semibold">{m.estudiante.nombre_completo}</p>
                    <p className="text-xs text-texto-suave">
                        {m.estudiante.documento ?? '—'} · {m.estudiante.email}
                    </p>
                </div>
            ),
        },
        {
            titulo: 'Grupo',
            celda: (m) => (
                <div>
                    <Link to={`/grupos/${m.grupo.id}`} className="font-semibold text-primario hover:underline">
                        {m.grupo.nombre}
                    </Link>
                    <p className="text-xs text-texto-suave">
                        {m.programa_completo ? 'Programa completo' : 'Módulo suelto'} · grupo {m.grupo.estado_etiqueta.toLowerCase()}
                    </p>
                </div>
            ),
        },
        {
            titulo: 'Estado',
            celda: (m) => (
                <div className="space-y-1">
                    <Insignia tono={TONOS[m.estado]}>{m.estado_etiqueta}</Insignia>
                    {m.motivo_retiro && <p className="text-xs text-texto-suave">Motivo: {m.motivo_retiro}</p>}
                </div>
            ),
        },
        {
            titulo: 'Origen',
            celda: (m) => <span className="text-texto-suave">{m.origen_etiqueta}</span>,
        },
        {
            titulo: 'Nota',
            className: 'text-right',
            celda: (m) => (m.nota_final !== null ? `${m.nota_final} (${m.resultado_etiqueta})` : '—'),
        },
        {
            titulo: 'Acciones',
            className: 'text-right',
            celda: (m) => (
                <div className="flex flex-wrap justify-end gap-1">
                    {ACCIONES.filter(({ accion }) => m.acciones[accion]).map(({ accion, texto, variante }) => (
                        <Boton
                            key={accion}
                            type="button"
                            variante={variante}
                            className="px-2 py-1 text-xs"
                            aria-label={`${texto} la matrícula de ${m.estudiante.nombre_completo}`}
                            onClick={() => setPendiente({ accion, matricula: m })}
                        >
                            {texto}
                        </Boton>
                    ))}
                </div>
            ),
        },
    ];

    return (
        <>
            <EncabezadoPagina
                titulo="Matrículas"
                descripcion="Inscripciones de estudiantes. Una matrícula nunca se borra: se retira o se anula."
                acciones={<Boton onClick={() => setInscribiendo(true)}>+ Inscribir estudiante</Boton>}
            />

            {aviso && (
                <div className="mb-4">
                    <Alerta tipo="exito">
                        <p>{aviso.mensaje}</p>
                        {aviso.password && (
                            <p className="mt-1">
                                Contraseña temporal: <code className="font-bold">{aviso.password}</code> (deberá cambiarla al entrar).
                            </p>
                        )}
                    </Alerta>
                </div>
            )}

            <form onSubmit={alBuscar} className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:items-end" role="search">
                <Campo
                    etiqueta="Buscar"
                    placeholder="Nombre, apellidos, documento o correo"
                    value={busqueda}
                    maxLength={100}
                    onChange={(e) => setBusqueda(e.target.value)}
                />
                <Selector
                    etiqueta="Estado"
                    vacio="Todos"
                    value={filtros.estado}
                    opciones={(opciones?.estados ?? []).map((e) => ({ valor: e.valor, texto: e.texto }))}
                    onChange={(e) => filtrar({ estado: e.target.value })}
                />
                <Selector
                    etiqueta="Grupo"
                    vacio="Todos"
                    value={filtros.grupo_id}
                    opciones={(opciones?.grupos ?? []).map((g) => ({ valor: g.id, texto: g.nombre }))}
                    onChange={(e) => filtrar({ grupo_id: e.target.value })}
                />
                <div className="flex gap-2">
                    <Boton type="submit" variante="secundario" className="flex-1">
                        Buscar
                    </Boton>
                    <Boton
                        type="button"
                        variante="fantasma"
                        onClick={() => {
                            setBusqueda('');
                            setFiltros(SIN_FILTROS);
                        }}
                    >
                        Limpiar
                    </Boton>
                </div>
            </form>

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {cargando && !datos && <Cargando />}

            {datos && (
                <div aria-busy={cargando}>
                    <Tabla columnas={columnas} filas={datos.data} clave={(m) => m.id} vacio="No hay matrículas con esos filtros." />
                    <Paginacion meta={datos.meta} alCambiar={(page) => filtrar({ page })} />
                </div>
            )}

            <FormularioInscripcion abierto={inscribiendo} opciones={opciones} alCerrar={() => setInscribiendo(false)} alInscribir={alInscribir} />
            <ModalAccionMatricula accion={pendiente?.accion ?? null} matricula={pendiente?.matricula ?? null} alCerrar={() => setPendiente(null)} alCompletar={alCompletar} />
        </>
    );
}
