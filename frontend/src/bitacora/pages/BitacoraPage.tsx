import { useState, type FormEvent } from 'react';
import { Alerta, Boton, Campo, Cargando, Insignia, Paginacion, Selector, Tabla, Tarjeta, type Columna } from '@/components';
import { erroresDeCampo } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { formatearNumero, TarjetaKpi } from '@/analitica/components';
import { bitacoraApi, EVENTOS, type EventoBitacora, type FiltrosBitacora, type RegistroBitacora } from '@/bitacora/api';

const VACIO: FiltrosBitacora = { evento: '', buscar: '', desde: '', hasta: '' };

const TONO_EVENTO: Record<EventoBitacora, 'exito' | 'peligro' | 'neutro' | 'primario' | 'aviso'> = {
    login_exitoso: 'exito',
    login_fallido: 'peligro',
    logout: 'neutro',
    acceso: 'primario',
    acceso_denegado: 'aviso',
};

const fechaHora = new Intl.DateTimeFormat('es-BO', { dateStyle: 'short', timeStyle: 'medium' });

/** Bitacora de auditoria: indicadores de seguridad y registros filtrables. */
export function BitacoraPage() {
    const [borrador, setBorrador] = useState<FiltrosBitacora>(VACIO);
    const [filtros, setFiltros] = useState<FiltrosBitacora>(VACIO);
    const [pagina, setPagina] = useState(1);
    const [errores, setErrores] = useState<Errores<FiltrosBitacora>>({});

    const resumen = useConsulta(() => bitacoraApi.resumen(), []);
    const registros = useConsulta(
        () =>
            bitacoraApi.listar(filtros, pagina).catch((error) => {
                // Si el servidor rechaza un filtro, se muestra junto al campo.
                const delServidor = erroresDeCampo(error);
                if (hayErrores(delServidor)) {
                    setErrores(delServidor as Errores<FiltrosBitacora>);
                }
                throw error;
            }),
        [filtros, pagina],
    );

    const aplicar = (evento: FormEvent) => {
        evento.preventDefault();
        const encontrados = validarFiltros(borrador);
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }
        setPagina(1);
        setFiltros({ ...borrador, buscar: borrador.buscar.trim() });
    };

    const limpiar = () => {
        setBorrador(VACIO);
        setFiltros(VACIO);
        setErrores({});
        setPagina(1);
    };

    const columnas: Columna<RegistroBitacora>[] = [
        { titulo: 'Fecha', celda: (r) => (r.fecha ? fechaHora.format(new Date(r.fecha)) : '—'), className: 'whitespace-nowrap' },
        {
            titulo: 'Evento',
            celda: (r) => <Insignia tono={TONO_EVENTO[r.evento] ?? 'neutro'}>{EVENTOS.find((e) => e.valor === r.evento)?.texto ?? r.evento}</Insignia>,
        },
        {
            titulo: 'Usuario',
            celda: (r) => (
                <>
                    <span className="block">{r.usuario ?? '—'}</span>
                    {r.email && <span className="block text-xs text-texto-suave">{r.email}</span>}
                </>
            ),
        },
        { titulo: 'IP', celda: (r) => <code className="text-xs">{r.ip ?? '—'}</code> },
        {
            titulo: 'Recurso',
            celda: (r) => (
                <span className="break-all">
                    {r.metodo && <span className="mr-1 text-xs font-semibold text-texto-suave">{r.metodo}</span>}
                    {r.recurso ?? '—'}
                </span>
            ),
        },
        { titulo: 'Código', celda: (r) => r.codigo_estado ?? '—', className: 'text-right' },
    ];

    return (
        <>
            <EncabezadoPagina titulo="Bitácora" descripcion="Inicios de sesión, intentos fallidos y recursos más visitados." />

            {resumen.error && <Alerta tipo="peligro">{resumen.error}</Alerta>}
            {resumen.cargando && !resumen.datos && <Cargando texto="Cargando indicadores…" />}

            {resumen.datos && (
                <div className="mb-8 space-y-4">
                    <p className="text-sm text-texto-suave">Últimos {resumen.datos.periodo_dias} días.</p>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                        <TarjetaKpi icono="🔓" etiqueta="Inicios de sesión" valor={formatearNumero(resumen.datos.logins_exitosos)} tono="exito" />
                        <TarjetaKpi icono="🚫" etiqueta="Intentos fallidos" valor={formatearNumero(resumen.datos.logins_fallidos)} tono="peligro" />
                        <TarjetaKpi icono="📡" etiqueta="Accesos" valor={formatearNumero(resumen.datos.accesos)} />
                        <TarjetaKpi icono="⛔" etiqueta="Accesos denegados" valor={formatearNumero(resumen.datos.accesos_denegados)} tono="aviso" />
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                        <TablaRanking
                            titulo="Recursos más accedidos"
                            columna="Recurso"
                            filas={resumen.datos.recursos_mas_accedidos.map((r) => [r.recurso, r.total])}
                        />
                        <TablaRanking
                            titulo="IPs con más intentos fallidos"
                            columna="IP"
                            filas={resumen.datos.ips_con_mas_fallos.map((r) => [r.ip, r.total])}
                        />
                        <TablaRanking
                            titulo="Páginas más visitadas"
                            columna="Página"
                            filas={resumen.datos.paginas_mas_visitadas.map((r) => [r.ruta, r.total])}
                        />
                    </div>
                </div>
            )}

            <Tarjeta titulo="Registros">
                <form onSubmit={aplicar} noValidate className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.5fr_1fr_1fr_auto]" aria-label="Filtros de la bitácora">
                    <Selector
                        etiqueta="Tipo de evento"
                        vacio="Todos"
                        opciones={EVENTOS.map((e) => ({ valor: e.valor, texto: e.texto }))}
                        value={borrador.evento}
                        error={errores.evento}
                        onChange={(e) => setBorrador({ ...borrador, evento: e.target.value })}
                    />
                    <Campo
                        etiqueta="Buscar"
                        type="search"
                        placeholder="IP, correo o recurso"
                        maxLength={100}
                        value={borrador.buscar}
                        error={errores.buscar}
                        onChange={(e) => setBorrador({ ...borrador, buscar: e.target.value })}
                    />
                    <Campo etiqueta="Desde" type="date" value={borrador.desde} error={errores.desde} onChange={(e) => setBorrador({ ...borrador, desde: e.target.value })} />
                    <Campo etiqueta="Hasta" type="date" value={borrador.hasta} error={errores.hasta} onChange={(e) => setBorrador({ ...borrador, hasta: e.target.value })} />
                    <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-1">
                        <Boton type="submit">Filtrar</Boton>
                        <Boton type="button" variante="fantasma" onClick={limpiar}>
                            Limpiar
                        </Boton>
                    </div>
                </form>

                {registros.error && <Alerta tipo="peligro">{registros.error}</Alerta>}
                {registros.cargando && !registros.datos && <Cargando />}

                {registros.datos && (
                    <div aria-busy={registros.cargando}>
                        <p className="mb-2 text-sm text-texto-suave" role="status">
                            {formatearNumero(registros.datos.meta.total)} registros encontrados.
                        </p>
                        <Tabla columnas={columnas} filas={registros.datos.data} clave={(r) => r.id} vacio="No hay registros con esos filtros." />
                        <Paginacion meta={registros.datos.meta} alCambiar={setPagina} />
                    </div>
                )}
            </Tarjeta>
        </>
    );
}

function validarFiltros(filtros: FiltrosBitacora): Errores<FiltrosBitacora> {
    const errores = validar(filtros, { buscar: [reglas.maximo('La búsqueda', 100)] });
    const formato = /^\d{4}-\d{2}-\d{2}$/;

    if (filtros.desde && (!formato.test(filtros.desde) || Number.isNaN(Date.parse(filtros.desde)))) {
        errores.desde = 'La fecha "desde" no es válida.';
    }
    if (filtros.hasta && (!formato.test(filtros.hasta) || Number.isNaN(Date.parse(filtros.hasta)))) {
        errores.hasta = 'La fecha "hasta" no es válida.';
    }
    if (!errores.desde && !errores.hasta && filtros.desde && filtros.hasta && filtros.hasta < filtros.desde) {
        errores.hasta = 'La fecha "hasta" debe ser igual o posterior a "desde".';
    }

    return errores;
}

function TablaRanking({ titulo, columna, filas }: { titulo: string; columna: string; filas: [string, number][] }) {
    return (
        <Tarjeta titulo={titulo}>
            {filas.length === 0 ? (
                <p className="py-4 text-center text-sm text-texto-suave">Sin datos en el período.</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <caption className="sr-only">{titulo}</caption>
                        <thead className="text-texto-suave">
                            <tr>
                                <th scope="col" className="w-8 py-2 font-semibold">
                                    #
                                </th>
                                <th scope="col" className="py-2 font-semibold">
                                    {columna}
                                </th>
                                <th scope="col" className="py-2 text-right font-semibold">
                                    Total
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-borde">
                            {filas.map(([nombre, total], i) => (
                                <tr key={nombre}>
                                    <td className="py-2 text-texto-suave">{i + 1}</td>
                                    <th scope="row" className="py-2 font-normal break-all text-texto">
                                        {nombre}
                                    </th>
                                    <td className="py-2 text-right font-semibold tabular-nums">{formatearNumero(total)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </Tarjeta>
    );
}
