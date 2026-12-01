import { useId, useState, type FormEvent } from 'react';
import { Alerta, Cargando, Insignia, Paginacion, Selector, Tabla, Tarjeta, type Columna } from '@/components';
import { erroresDeCampo } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { formatearNumero, TarjetaKpi } from '@/analitica/components';
import { bitacoraApi, EVENTOS, type EventoBitacora, type FiltrosBitacora, type RegistroBitacora } from '@/bitacora/api';

const VACIO: FiltrosBitacora = { evento: '', buscar: '', desde: '', hasta: '' };

const TONO_EVENTO: Record<EventoBitacora, 'exito' | 'peligro' | 'neutro' | 'info' | 'aviso'> = {
    login_exitoso: 'exito',
    login_fallido: 'peligro',
    logout: 'neutro',
    acceso: 'info',
    acceso_denegado: 'aviso',
};

const fechaHora = new Intl.DateTimeFormat('es-BO', { dateStyle: 'short', timeStyle: 'medium' });

/** Bitacora de auditoria: indicadores de seguridad y registros filtrables. */
export function BitacoraPage() {
    const [borrador, setBorrador] = useState<FiltrosBitacora>(VACIO);
    const [filtros, setFiltros] = useState<FiltrosBitacora>(VACIO);
    const [pagina, setPagina] = useState(1);
    const [errores, setErrores] = useState<Errores<FiltrosBitacora>>({});
    const idBuscar = useId();

    const resumen = useConsulta('bitacora.resumen', () => bitacoraApi.resumen(), []);
    const registros = useConsulta('bitacora.registros', 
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

    const hayFiltros = Object.values(filtros).some((valor) => valor !== '');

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
        { titulo: 'Fecha', celda: (r) => (r.fecha ? fechaHora.format(new Date(r.fecha)) : '--'), className: 'text-nowrap small' },
        {
            titulo: 'Evento',
            celda: (r) => <Insignia tono={TONO_EVENTO[r.evento] ?? 'neutro'}>{EVENTOS.find((e) => e.valor === r.evento)?.texto ?? r.evento}</Insignia>,
        },
        {
            titulo: 'Usuario',
            celda: (r) => (
                <>
                    <div className="fw-semibold">{r.usuario ?? <span className="text-secondary fw-normal">--</span>}</div>
                    {r.email && <div className="small text-secondary">{r.email}</div>}
                </>
            ),
        },
        { titulo: 'IP', celda: (r) => (r.ip ? <code className="small">{r.ip}</code> : <span className="text-secondary">--</span>) },
        {
            titulo: 'Recurso',
            celda: (r) => (
                <span className="small text-break">
                    {r.metodo && <span className="badge text-bg-light border font-monospace me-1">{r.metodo}</span>}
                    {r.recurso ?? '--'}
                </span>
            ),
        },
        { titulo: 'Código', celda: (r) => r.codigo_estado ?? '--', className: 'text-end' },
    ];

    return (
        <>
            <EncabezadoPagina
                titulo="Bitácora"
                descripcion={
                    resumen.datos
                        ? `Inicios de sesión, intentos fallidos y recursos más visitados en los últimos ${resumen.datos.periodo_dias} días.`
                        : 'Inicios de sesión, intentos fallidos y recursos más visitados.'
                }
            />

            {resumen.error && <Alerta tipo="peligro">{resumen.error}</Alerta>}
            {resumen.cargando && !resumen.datos && <Cargando texto="Cargando indicadores…" />}

            {resumen.datos && (
                <>
                    <section aria-label="Indicadores de seguridad" className="row g-3 mb-4">
                        <div className="col-6 col-xl-3">
                            <TarjetaKpi icono="bi-box-arrow-in-right" etiqueta="Inicios de sesión" valor={formatearNumero(resumen.datos.logins_exitosos)} detalle="Exitosos" tono="exito" />
                        </div>
                        <div className="col-6 col-xl-3">
                            <TarjetaKpi icono="bi-shield-exclamation" etiqueta="Intentos fallidos" valor={formatearNumero(resumen.datos.logins_fallidos)} detalle="Credenciales incorrectas" tono="peligro" />
                        </div>
                        <div className="col-6 col-xl-3">
                            <TarjetaKpi icono="bi-broadcast" etiqueta="Accesos" valor={formatearNumero(resumen.datos.accesos)} detalle="Peticiones autenticadas" />
                        </div>
                        <div className="col-6 col-xl-3">
                            <TarjetaKpi icono="bi-slash-circle" etiqueta="Accesos denegados" valor={formatearNumero(resumen.datos.accesos_denegados)} detalle="Sin permiso" tono="aviso" />
                        </div>
                    </section>

                    <div className="row g-3 mb-4">
                        <div className="col-lg-4">
                            <TablaRanking titulo="Recursos más accedidos" columna="Recurso" filas={resumen.datos.recursos_mas_accedidos.map((r) => [r.recurso, r.total])} />
                        </div>
                        <div className="col-lg-4">
                            <TablaRanking titulo="IPs con más intentos fallidos" columna="IP" filas={resumen.datos.ips_con_mas_fallos.map((r) => [r.ip, r.total])} />
                        </div>
                        <div className="col-lg-4">
                            <TablaRanking titulo="Páginas más visitadas" columna="Página" filas={resumen.datos.paginas_mas_visitadas.map((r) => [r.ruta, r.total])} />
                        </div>
                    </div>
                </>
            )}

            <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-3">
                <h3 className="h5 mb-0">Registros</h3>
                {registros.datos && (
                    <small className="text-secondary" role="status">
                        {formatearNumero(registros.datos.meta.total)} registro(s) encontrados
                    </small>
                )}
            </div>

            <form onSubmit={aplicar} noValidate className="card card-body mb-3" aria-label="Filtros de la bitácora">
                <div className="row g-2">
                    <Selector
                        etiqueta="Tipo de evento"
                        etiquetaOculta
                        className="col-md-3"
                        vacio="-- Todos los eventos --"
                        opciones={EVENTOS.map((e) => ({ valor: e.valor, texto: e.texto }))}
                        value={borrador.evento}
                        error={errores.evento}
                        onChange={(e) => setBorrador({ ...borrador, evento: e.target.value })}
                    />
                    <div className="col-md-3">
                        <label htmlFor={idBuscar} className="visually-hidden">
                            Buscar por IP, correo o recurso
                        </label>
                        <input
                            id={idBuscar}
                            type="search"
                            className={`form-control ${errores.buscar ? 'is-invalid' : ''}`}
                            placeholder="IP, correo o recurso..."
                            maxLength={100}
                            value={borrador.buscar}
                            aria-invalid={Boolean(errores.buscar)}
                            aria-describedby={errores.buscar ? `${idBuscar}-error` : undefined}
                            onChange={(e) => setBorrador({ ...borrador, buscar: e.target.value })}
                        />
                        {errores.buscar && (
                            <div id={`${idBuscar}-error`} className="invalid-feedback">
                                {errores.buscar}
                            </div>
                        )}
                    </div>
                    <CampoFecha etiqueta="Desde" valor={borrador.desde} error={errores.desde} alCambiar={(desde) => setBorrador({ ...borrador, desde })} />
                    <CampoFecha etiqueta="Hasta" valor={borrador.hasta} error={errores.hasta} alCambiar={(hasta) => setBorrador({ ...borrador, hasta })} />
                    <div className="col-md-2 d-flex align-items-start gap-2">
                        <button className="btn btn-secondary flex-grow-1" type="submit">
                            Filtrar
                        </button>
                        {(hayFiltros || hayErrores(errores)) && (
                            <button type="button" className="btn btn-outline-danger" onClick={limpiar} title="Quitar filtros">
                                <i className="bi bi-x-lg" aria-hidden />
                                <span className="visually-hidden">Quitar filtros</span>
                            </button>
                        )}
                    </div>
                </div>
            </form>

            {registros.error && <Alerta tipo="peligro">{registros.error}</Alerta>}
            {registros.cargando && !registros.datos && <Cargando />}

            {registros.datos && (
                <div aria-busy={registros.cargando}>
                    <Tabla columnas={columnas} filas={registros.datos.data} clave={(r) => r.id} vacio="No hay registros que coincidan con el filtro." />
                    <Paginacion meta={registros.datos.meta} alCambiar={setPagina} />
                </div>
            )}
        </>
    );
}

/** Fecha del filtro con su rotulo a la izquierda (input-group de Bootstrap). */
function CampoFecha({ etiqueta, valor, error, alCambiar }: { etiqueta: string; valor: string; error?: string; alCambiar: (valor: string) => void }) {
    const id = useId();

    return (
        <div className="col-md-2">
            <div className={`input-group ${error ? 'has-validation' : ''}`}>
                <label htmlFor={id} className="input-group-text">
                    {etiqueta}
                </label>
                <input
                    id={id}
                    type="date"
                    className={`form-control ${error ? 'is-invalid' : ''}`}
                    value={valor}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? `${id}-error` : undefined}
                    onChange={(e) => alCambiar(e.target.value)}
                />
                {error && (
                    <div id={`${id}-error`} className="invalid-feedback">
                        {error}
                    </div>
                )}
            </div>
        </div>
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

/** Ranking del periodo como las tablas del panel original: card > table-responsive > table. */
function TablaRanking({ titulo, columna, filas }: { titulo: string; columna: string; filas: [string, number][] }) {
    return (
        <Tarjeta titulo={titulo} className="h-100" sinRelleno>
            <div className="table-responsive">
                <table className="table table-hover tabla-compacta align-middle mb-0">
                    <caption className="visually-hidden">{titulo}</caption>
                    <thead className="table-light">
                        <tr>
                            <th scope="col" style={{ width: '3rem' }}>
                                #
                            </th>
                            <th scope="col">{columna}</th>
                            <th scope="col" className="text-end">
                                Total
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {filas.length === 0 && (
                            <tr>
                                <td colSpan={3} className="text-center text-secondary fw-normal py-4">
                                    Sin datos en el período.
                                </td>
                            </tr>
                        )}
                        {filas.map(([nombre, total], i) => (
                            <tr key={nombre}>
                                <td className="text-secondary">{i + 1}</td>
                                <th scope="row" className="fw-normal small text-break">
                                    {nombre}
                                </th>
                                <td className="text-end fw-semibold">{formatearNumero(total)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Tarjeta>
    );
}
