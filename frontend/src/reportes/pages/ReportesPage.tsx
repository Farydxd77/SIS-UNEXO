import { useState } from 'react';
import { Alerta, Boton, Cargando } from '@/components';
import { mensajeDeError } from '@/lib/errores';
import { formatearFecha, formatearMoneda } from '@/lib/formato';
import { Pestanas } from '@/pagos/components/Pestanas';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { reportesApi, type FiltrosReporte, type OpcionesReportes, type Reporte, type TipoDato, type TipoReporte } from '../api';

const sinFiltros: FiltrosReporte = { desde: '', hasta: '', programa_id: '', cohorte_id: '', estado: '', origen: '', tipo: '' };

const numero = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 });
const fechaHora = new Intl.DateTimeFormat('es-BO', { dateStyle: 'long', timeStyle: 'short' });

/** Que filtros usa cada reporte. */
const filtrosDe: Record<TipoReporte, (keyof FiltrosReporte)[]> = {
    matriculas: ['desde', 'hasta', 'programa_id', 'cohorte_id', 'estado', 'origen'],
    pagos: ['desde', 'hasta', 'estado', 'tipo'],
    grupos: ['programa_id', 'cohorte_id', 'estado'],
};

function formatear(valor: string | number | null | undefined, tipo: TipoDato): string {
    if (valor === null || valor === undefined || valor === '') {
        return '—';
    }

    switch (tipo) {
        case 'moneda':
            return formatearMoneda(Number(valor));
        case 'numero':
            return numero.format(Number(valor));
        case 'porcentaje':
            return `${numero.format(Number(valor))} %`;
        case 'fecha':
            return formatearFecha(String(valor));
        default:
            return String(valor);
    }
}

/** CU09: reportes del administrador, para ver en pantalla, imprimir (PDF) o descargar en CSV. */
export function ReportesPage() {
    const [tipo, setTipo] = useState<TipoReporte>('matriculas');
    const [borrador, setBorrador] = useState<FiltrosReporte>(sinFiltros);
    const [filtros, setFiltros] = useState<FiltrosReporte>(sinFiltros);
    const [descargando, setDescargando] = useState(false);
    const [errorDescarga, setErrorDescarga] = useState<string | null>(null);

    const opciones = useConsulta('reportes.opciones', () => reportesApi.opciones(), []);
    const { datos, cargando, error } = useConsulta('reportes.generar', () => reportesApi.generar(tipo, filtros), [tipo, filtros]);

    const cambiarTipo = (nuevo: TipoReporte) => {
        setTipo(nuevo);
        setBorrador(sinFiltros);
        setFiltros(sinFiltros);
        setErrorDescarga(null);
    };

    const descargar = async () => {
        setDescargando(true);
        setErrorDescarga(null);
        try {
            await reportesApi.descargarCsv(tipo, filtros);
        } catch (e) {
            setErrorDescarga(mensajeDeError(e));
        } finally {
            setDescargando(false);
        }
    };

    return (
        <>
            <div className="d-print-none">
                <EncabezadoPagina
                    titulo="Reportes"
                    descripcion="Matrículas, pagos e ingresos y ocupación de grupos, con filtros para imprimir o descargar."
                    acciones={
                        <>
                            <Boton variante="contorno" icono="bi-printer" disabled={!datos} onClick={() => window.print()}>
                                Imprimir / PDF
                            </Boton>
                            <Boton variante="exito" icono="bi-file-earmark-spreadsheet" cargando={descargando} disabled={!datos} onClick={descargar}>
                                Descargar Excel (CSV)
                            </Boton>
                        </>
                    }
                />

                <Pestanas
                    etiqueta="Tipo de reporte"
                    pestanas={[
                        { id: 'matriculas', texto: 'Matrículas', icono: 'bi-person-check' },
                        { id: 'pagos', texto: 'Pagos e ingresos', icono: 'bi-cash-coin' },
                        { id: 'grupos', texto: 'Ocupación de grupos', icono: 'bi-people' },
                    ]}
                    activa={tipo}
                    alCambiar={cambiarTipo}
                />

                {opciones.error && <Alerta tipo="peligro">{opciones.error}</Alerta>}
                {opciones.datos && (
                    <FormularioFiltros
                        tipo={tipo}
                        opciones={opciones.datos}
                        borrador={borrador}
                        alCambiar={setBorrador}
                        alFiltrar={() => setFiltros(borrador)}
                        alLimpiar={() => {
                            setBorrador(sinFiltros);
                            setFiltros(sinFiltros);
                        }}
                        hayFiltros={Object.values(filtros).some((valor) => valor !== '')}
                    />
                )}

                {errorDescarga && <Alerta tipo="peligro">{errorDescarga}</Alerta>}
            </div>

            {error && <Alerta tipo="peligro">{error}</Alerta>}
            {cargando && !datos && <Cargando texto="Generando reporte…" />}
            {datos && (
                <div role="tabpanel" aria-busy={cargando}>
                    <EncabezadoImpresion reporte={datos} filtros={descripcionFiltros(tipo, filtros, opciones.datos)} />
                    <Resumen reporte={datos} />
                    <TablaReporte reporte={datos} />
                </div>
            )}
        </>
    );
}

function FormularioFiltros({
    tipo,
    opciones,
    borrador,
    alCambiar,
    alFiltrar,
    alLimpiar,
    hayFiltros,
}: {
    tipo: TipoReporte;
    opciones: OpcionesReportes;
    borrador: FiltrosReporte;
    alCambiar: (filtros: FiltrosReporte) => void;
    alFiltrar: () => void;
    alLimpiar: () => void;
    hayFiltros: boolean;
}) {
    const usa = (campo: keyof FiltrosReporte) => filtrosDe[tipo].includes(campo);
    const cambiar = (campo: keyof FiltrosReporte, valor: string) => alCambiar({ ...borrador, [campo]: valor });
    const cohortes = opciones.cohortes.filter((c) => borrador.programa_id === '' || String(c.programa_id) === borrador.programa_id);
    const estados = tipo === 'matriculas' ? opciones.estados_matricula : tipo === 'pagos' ? opciones.estados_pago : opciones.estados_grupo;

    return (
        <form
            className="card card-body mb-3"
            onSubmit={(e) => {
                e.preventDefault();
                alFiltrar();
            }}
        >
            <div className="row g-2 align-items-end">
                {usa('desde') && (
                    <div className="col-md-6 col-xl-4">
                        <div className="input-group">
                            <label htmlFor="rep-desde" className="input-group-text">
                                Desde
                            </label>
                            <input id="rep-desde" type="date" className="form-control" value={borrador.desde} onChange={(e) => cambiar('desde', e.target.value)} />
                            <label htmlFor="rep-hasta" className="input-group-text">
                                Hasta
                            </label>
                            <input id="rep-hasta" type="date" className="form-control" value={borrador.hasta} onChange={(e) => cambiar('hasta', e.target.value)} />
                        </div>
                    </div>
                )}
                {usa('programa_id') && (
                    <div className="col-md-6 col-xl-3">
                        <label htmlFor="rep-programa" className="visually-hidden">
                            Programa
                        </label>
                        <select
                            id="rep-programa"
                            className="form-select"
                            value={borrador.programa_id}
                            onChange={(e) => alCambiar({ ...borrador, programa_id: e.target.value, cohorte_id: '' })}
                        >
                            <option value="">-- Todos los programas --</option>
                            {opciones.programas.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.codigo} · {p.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {usa('cohorte_id') && (
                    <div className="col-md-6 col-xl-3">
                        <label htmlFor="rep-cohorte" className="visually-hidden">
                            Cohorte
                        </label>
                        <select id="rep-cohorte" className="form-select" value={borrador.cohorte_id} onChange={(e) => cambiar('cohorte_id', e.target.value)}>
                            <option value="">-- Todas las cohortes --</option>
                            {cohortes.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.nombre}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                <div className="col-6 col-md-3 col-xl-2">
                    <label htmlFor="rep-estado" className="visually-hidden">
                        Estado
                    </label>
                    <select id="rep-estado" className="form-select" value={borrador.estado} onChange={(e) => cambiar('estado', e.target.value)}>
                        <option value="">-- Todos los estados --</option>
                        {estados.map((o) => (
                            <option key={o.valor} value={o.valor}>
                                {o.texto}
                            </option>
                        ))}
                    </select>
                </div>
                {usa('origen') && (
                    <div className="col-6 col-md-3 col-xl-2">
                        <label htmlFor="rep-origen" className="visually-hidden">
                            Origen
                        </label>
                        <select id="rep-origen" className="form-select" value={borrador.origen} onChange={(e) => cambiar('origen', e.target.value)}>
                            <option value="">-- Todos los orígenes --</option>
                            {opciones.origenes_matricula.map((o) => (
                                <option key={o.valor} value={o.valor}>
                                    {o.texto}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                {usa('tipo') && (
                    <div className="col-6 col-md-3 col-xl-2">
                        <label htmlFor="rep-tipo" className="visually-hidden">
                            Método
                        </label>
                        <select id="rep-tipo" className="form-select" value={borrador.tipo} onChange={(e) => cambiar('tipo', e.target.value)}>
                            <option value="">-- Todos los métodos --</option>
                            {opciones.metodos_pago.map((o) => (
                                <option key={o.valor} value={o.valor}>
                                    {o.texto}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
                <div className="col-auto d-flex gap-2">
                    <button className="btn btn-secondary px-4" type="submit">
                        Generar
                    </button>
                    {hayFiltros && (
                        <button type="button" className="btn btn-outline-danger" title="Limpiar filtros" onClick={alLimpiar}>
                            X
                        </button>
                    )}
                </div>
            </div>
        </form>
    );
}

/** Texto de los filtros aplicados, para la hoja impresa. */
function descripcionFiltros(tipo: TipoReporte, filtros: FiltrosReporte, opciones: OpcionesReportes | null): string {
    const partes: string[] = [];
    const texto = (lista: { valor: string; texto: string }[] | undefined, valor: string) => lista?.find((o) => o.valor === valor)?.texto ?? valor;

    if (filtros.desde || filtros.hasta) {
        partes.push(`Fechas: ${filtros.desde ? formatearFecha(filtros.desde) : 'inicio'} a ${filtros.hasta ? formatearFecha(filtros.hasta) : 'hoy'}`);
    }
    if (filtros.programa_id) {
        partes.push(`Programa: ${opciones?.programas.find((p) => String(p.id) === filtros.programa_id)?.nombre ?? filtros.programa_id}`);
    }
    if (filtros.cohorte_id) {
        partes.push(`Cohorte: ${opciones?.cohortes.find((c) => String(c.id) === filtros.cohorte_id)?.nombre ?? filtros.cohorte_id}`);
    }
    if (filtros.estado) {
        const estados = tipo === 'matriculas' ? opciones?.estados_matricula : tipo === 'pagos' ? opciones?.estados_pago : opciones?.estados_grupo;
        partes.push(`Estado: ${texto(estados, filtros.estado)}`);
    }
    if (filtros.origen) {
        partes.push(`Origen: ${texto(opciones?.origenes_matricula, filtros.origen)}`);
    }
    if (filtros.tipo) {
        partes.push(`Método: ${texto(opciones?.metodos_pago, filtros.tipo)}`);
    }

    return partes.length ? partes.join(' · ') : 'Sin filtros (todos los registros)';
}

/** Solo se ve al imprimir: membrete de UNEXO, titulo, filtros y fecha. */
function EncabezadoImpresion({ reporte, filtros }: { reporte: Reporte; filtros: string }) {
    return (
        <div className="d-none d-print-block mb-3">
            <div className="d-flex justify-content-between align-items-end border-bottom pb-2 mb-2">
                <div>
                    <div className="fw-bold fs-5">UNEXO</div>
                    <div className="small text-secondary">Unidad de Emprendimiento y Tecnología Avanzada</div>
                </div>
                <div className="small text-secondary text-end">Generado el {fechaHora.format(new Date(reporte.generado_en))}</div>
            </div>
            <h2 className="h4 mb-1">{reporte.titulo}</h2>
            <div className="small">{filtros}</div>
        </div>
    );
}

function Resumen({ reporte }: { reporte: Reporte }) {
    return (
        <section aria-label="Resumen del reporte" className="row g-2 mb-3">
            {reporte.resumen.map((dato) => (
                <div key={dato.etiqueta} className="col-6 col-md-4 col-xl">
                    <div className="card card-body py-2 h-100">
                        <div className="small text-secondary">{dato.etiqueta}</div>
                        <div className="fs-5 fw-semibold">{formatear(dato.valor, dato.tipo)}</div>
                    </div>
                </div>
            ))}
        </section>
    );
}

function TablaReporte({ reporte }: { reporte: Reporte }) {
    const alineacion = (tipo: TipoDato) => (tipo === 'texto' || tipo === 'fecha' ? undefined : 'text-end');

    return (
        <>
            <div className="card">
                <div className="table-responsive">
                    <table className="table table-hover table-sm align-middle mb-0 tabla-reporte">
                        <caption className="visually-hidden">{reporte.titulo}</caption>
                        <thead className="table-light">
                            <tr>
                                {reporte.columnas.map((columna) => (
                                    <th key={columna.clave} scope="col" className={alineacion(columna.tipo)}>
                                        {columna.titulo}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {reporte.filas.length === 0 && (
                                <tr>
                                    <td colSpan={reporte.columnas.length} className="text-center text-secondary py-4">
                                        No hay registros que coincidan con los filtros.
                                    </td>
                                </tr>
                            )}
                            {reporte.filas.map((fila, indice) => (
                                <tr key={indice}>
                                    {reporte.columnas.map((columna) => (
                                        <td key={columna.clave} className={alineacion(columna.tipo)}>
                                            {formatear(fila[columna.clave], columna.tipo)}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            <p className="small text-secondary mt-2">
                {numero.format(reporte.filas.length)} {reporte.filas.length === 1 ? 'registro' : 'registros'}
                {reporte.filas.length >= reporte.limite && ` (se muestran los primeros ${numero.format(reporte.limite)}; usa los filtros para acotar)`}
            </p>
        </>
    );
}
