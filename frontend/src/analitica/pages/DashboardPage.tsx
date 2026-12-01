import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Boton, Cargando, Tarjeta } from '@/components';
import { formatearMoneda } from '@/lib/formato';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { analiticaApi, type EstadisticasPagos, type ResumenAnalitica } from '@/analitica/api';
import {
    COLORES,
    etiquetaDia,
    etiquetaMes,
    formatearNumero,
    GraficoBarras,
    GraficoColumnas,
    GraficoDona,
    GraficoLineas,
    Medidor,
    TarjetaKpi,
} from '@/analitica/components';

const NOMBRES_ROL: Record<string, string> = {
    administrador: 'Administradores',
    docente: 'Docentes',
    estudiante: 'Estudiantes',
};

/** Estadisticas del negocio y del flujo de accesos (permiso analitica.ver). */
export function DashboardPage() {
    const { tienePermiso } = useAuth();
    const verPagos = tienePermiso('pagos.gestionar');
    const { datos, cargando, error, recargar } = useConsulta('analitica.resumen', () => analiticaApi.resumen(), []);
    const pagos = useConsulta('analitica.pagos', () => (verPagos ? analiticaApi.estadisticasPagos() : Promise.resolve(null)), [verPagos]);

    return (
        <>
            <EncabezadoPagina
                titulo="Estadísticas"
                descripcion="Actividad del negocio y flujo de accesos al sitio."
                acciones={
                    <Boton
                        variante="contorno"
                        icono="bi-arrow-clockwise"
                        cargando={cargando}
                        onClick={() => {
                            recargar();
                            pagos.recargar();
                        }}
                    >
                        Actualizar
                    </Boton>
                }
            />

            {cargando && !datos && <Cargando texto="Calculando estadísticas…" />}
            {error && <Alerta tipo="peligro">{error}</Alerta>}

            {datos && (
                <>
                    <Kpis datos={datos} />
                    <SeccionNegocio datos={datos} />
                    {pagos.datos && <SeccionIngresos datos={pagos.datos} />}
                    <SeccionAccesos datos={datos} />
                </>
            )}
        </>
    );
}

/** Titulo de seccion como en el panel original: h5 con un enlace "Ver ..." a la derecha. */
function TituloSeccion({ id, children, enlace }: { id: string; children: ReactNode; enlace?: ReactNode }) {
    return (
        <div className="d-flex flex-wrap justify-content-between align-items-baseline gap-2 mb-3">
            <h3 id={id} className="h5 mb-0">
                {children}
            </h3>
            {enlace}
        </div>
    );
}

function Kpis({ datos }: { datos: ResumenAnalitica }) {
    const { kpis } = datos;

    return (
        <section aria-label="Indicadores clave" className="row g-3 mb-4">
            <div className="col-6 col-lg-4 col-xl">
                <TarjetaKpi icono="bi-people" etiqueta="Usuarios activos" valor={formatearNumero(kpis.usuarios_activos)} detalle="Con cuenta habilitada" />
            </div>
            <div className="col-6 col-lg-4 col-xl">
                <TarjetaKpi icono="bi-person-check" etiqueta="Matrículas vigentes" valor={formatearNumero(kpis.matriculas_vigentes)} detalle="Reservadas y activas" tono="exito" />
            </div>
            <div className="col-6 col-lg-4 col-xl">
                <TarjetaKpi icono="bi-journal-bookmark" etiqueta="Programas abiertos" valor={formatearNumero(kpis.programas_abiertos)} detalle="En la oferta" tono="peligro" />
            </div>
            <div className="col-6 col-lg-6 col-xl">
                <TarjetaKpi icono="bi-calendar3" etiqueta="Grupos en marcha" valor={formatearNumero(kpis.grupos_en_marcha)} detalle="Sin finalizar ni cancelar" tono="aviso" />
            </div>
            <div className="col-12 col-lg-6 col-xl">
                <TarjetaKpi icono="bi-eye" etiqueta="Visitas a páginas" valor={formatearNumero(kpis.visitas_totales)} detalle="Contador histórico" tono="acento" />
            </div>
        </section>
    );
}

function SeccionNegocio({ datos }: { datos: ResumenAnalitica }) {
    const { negocio } = datos;
    const ocupacion = negocio.ocupacion_cupos;

    return (
        <section aria-labelledby="titulo-negocio" className="mb-4">
            <TituloSeccion id="titulo-negocio">Negocio</TituloSeccion>

            <div className="row g-3 mb-3">
                <div className="col-xl-8">
                    <Tarjeta titulo="Matrículas por mes" className="h-100">
                        <p className="small text-secondary mb-3">Últimos 12 meses, todas las matrículas registradas.</p>
                        <GraficoColumnas
                            titulo="Matrículas por mes"
                            nombreValor="Matrículas"
                            datos={negocio.matriculas_por_mes.map((m) => ({ etiqueta: etiquetaMes(m.mes), valor: m.total }))}
                        />
                    </Tarjeta>
                </div>
                <div className="col-xl-4">
                    <Tarjeta titulo="Matrículas por estado" className="h-100">
                        <GraficoDona
                            titulo="Matrículas por estado"
                            unidad="matrículas"
                            datos={negocio.matriculas_por_estado.map((e) => ({ etiqueta: e.etiqueta, valor: e.total }))}
                        />
                    </Tarjeta>
                </div>
            </div>

            <div className="row g-3">
                <div className="col-lg-6 col-xl-4">
                    <Tarjeta titulo="Inscritos por programa" className="h-100">
                        <p className="small text-secondary mb-3">Estudiantes distintos con matrícula no anulada.</p>
                        <GraficoBarras
                            titulo="Inscritos por programa"
                            vacio="Aún no hay inscritos en programas."
                            datos={negocio.inscritos_por_programa.map((p) => ({ etiqueta: p.programa, detalle: p.codigo, valor: p.total }))}
                        />
                    </Tarjeta>
                </div>
                <div className="col-lg-6 col-xl-4">
                    <Tarjeta titulo="Grupos por estado" className="h-100">
                        <GraficoDona titulo="Grupos por estado" unidad="grupos" datos={negocio.grupos_por_estado.map((e) => ({ etiqueta: e.etiqueta, valor: e.total }))} />
                    </Tarjeta>
                </div>
                <div className="col-xl-4">
                    <Tarjeta titulo="Cupos y usuarios" className="h-100">
                        <Medidor
                            etiqueta="Ocupación de cupos"
                            porcentaje={ocupacion.porcentaje}
                            detalle={`${formatearNumero(ocupacion.inscritos)} de ${formatearNumero(ocupacion.cupo_total)} lugares en ${formatearNumero(ocupacion.grupos)} grupos en marcha`}
                        />
                        <hr className="my-4" />
                        <h4 className="h6 mb-3">Usuarios activos por rol</h4>
                        <GraficoBarras
                            titulo="Usuarios activos por rol"
                            color={COLORES.turquesa}
                            datos={negocio.usuarios_por_rol.map((r) => ({ etiqueta: NOMBRES_ROL[r.rol] ?? r.rol, valor: r.total }))}
                        />
                    </Tarjeta>
                </div>
            </div>
        </section>
    );
}

function SeccionIngresos({ datos }: { datos: EstadisticasPagos }) {
    const moneda = (valor: number) => formatearMoneda(valor);

    return (
        <section aria-labelledby="titulo-ingresos" className="mb-4">
            <TituloSeccion
                id="titulo-ingresos"
                enlace={
                    <Link to="/pagos/administrar" className="small">
                        Ver pagos
                    </Link>
                }
            >
                Ingresos
            </TituloSeccion>

            <div className="row g-3 mb-3">
                <div className="col-6 col-xl-3">
                    <TarjetaKpi icono="bi-cash-coin" etiqueta="Total recaudado" valor={moneda(datos.total_recaudado)} detalle="Pagos aprobados" tono="exito" />
                </div>
                <div className="col-6 col-xl-3">
                    <TarjetaKpi
                        icono="bi-check2-circle"
                        etiqueta="Tasa de aprobación"
                        valor={`${datos.tasa_aprobacion} %`}
                        detalle={`${formatearNumero(datos.aprobados)} aprobados · ${formatearNumero(datos.rechazados)} rechazados`}
                    />
                </div>
                <div className="col-6 col-xl-3">
                    <TarjetaKpi
                        icono="bi-hourglass-split"
                        etiqueta="Pendiente en cuotas"
                        valor={moneda(datos.monto_pendiente_cuotas)}
                        detalle={`${formatearNumero(datos.planes.vigentes)} planes vigentes`}
                        tono="aviso"
                    />
                </div>
                <div className="col-6 col-xl-3">
                    <TarjetaKpi icono="bi-exclamation-triangle" etiqueta="Cuotas vencidas" valor={formatearNumero(datos.cuotas_vencidas)} detalle="Sin pagar a la fecha" tono="peligro" />
                </div>
            </div>

            <div className="row g-3">
                <div className="col-xl-8">
                    <Tarjeta titulo="Ingresos por mes" className="h-100">
                        <GraficoColumnas
                            titulo="Ingresos por mes"
                            nombreValor="Recaudado"
                            color={COLORES.turquesaTexto}
                            formato={moneda}
                            datos={datos.ingresos_por_mes.map((m) => ({ etiqueta: etiquetaMes(m.mes), valor: m.total }))}
                        />
                    </Tarjeta>
                </div>
                <div className="col-xl-4">
                    <Tarjeta titulo="Recaudado por método" className="h-100">
                        <GraficoBarras
                            titulo="Recaudado por método de pago"
                            color={COLORES.turquesaTexto}
                            formato={moneda}
                            datos={datos.por_metodo.map((m) => ({ etiqueta: m.etiqueta, detalle: `${formatearNumero(m.cantidad)} pagos`, valor: m.total }))}
                        />
                    </Tarjeta>
                </div>
            </div>
        </section>
    );
}

function SeccionAccesos({ datos }: { datos: ResumenAnalitica }) {
    const { accesos } = datos;

    const totales = useMemo(
        () =>
            accesos.por_dia.reduce(
                (suma, dia) => ({
                    exitosos: suma.exitosos + dia.logins_exitosos,
                    fallidos: suma.fallidos + dia.logins_fallidos,
                    accesos: suma.accesos + dia.accesos,
                    denegados: suma.denegados + dia.accesos_denegados,
                }),
                { exitosos: 0, fallidos: 0, accesos: 0, denegados: 0 },
            ),
        [accesos.por_dia],
    );
    const categorias = accesos.por_dia.map((d) => etiquetaDia(d.fecha));

    return (
        <section aria-labelledby="titulo-accesos">
            <TituloSeccion
                id="titulo-accesos"
                enlace={
                    <Link to="/bitacora" className="small">
                        Ver bitácora
                    </Link>
                }
            >
                Accesos <small className="text-secondary fw-normal">&middot; últimos {accesos.periodo_dias} días</small>
            </TituloSeccion>

            <div className="row g-3 mb-3">
                <div className="col-6 col-xl-3">
                    <TarjetaKpi icono="bi-box-arrow-in-right" etiqueta="Inicios de sesión" valor={formatearNumero(totales.exitosos)} detalle="Exitosos" tono="exito" />
                </div>
                <div className="col-6 col-xl-3">
                    <TarjetaKpi icono="bi-shield-exclamation" etiqueta="Intentos fallidos" valor={formatearNumero(totales.fallidos)} detalle="Credenciales incorrectas" tono="peligro" />
                </div>
                <div className="col-6 col-xl-3">
                    <TarjetaKpi icono="bi-broadcast" etiqueta="Accesos a la API" valor={formatearNumero(totales.accesos)} detalle="Peticiones autenticadas" />
                </div>
                <div className="col-6 col-xl-3">
                    <TarjetaKpi icono="bi-slash-circle" etiqueta="Accesos denegados" valor={formatearNumero(totales.denegados)} detalle="Sin permiso" tono="aviso" />
                </div>
            </div>

            <div className="row g-3 mb-3">
                <div className="col-xl-6">
                    <Tarjeta titulo="Inicios de sesión por día" className="h-100">
                        <GraficoLineas
                            titulo="Inicios de sesión exitosos y fallidos por día"
                            categorias={categorias}
                            series={[
                                { nombre: 'Exitosos', color: COLORES.turquesa, valores: accesos.por_dia.map((d) => d.logins_exitosos) },
                                { nombre: 'Fallidos', color: COLORES.rojo, valores: accesos.por_dia.map((d) => d.logins_fallidos), punteada: true },
                            ]}
                        />
                    </Tarjeta>
                </div>
                <div className="col-xl-6">
                    <Tarjeta titulo="Accesos por día" className="h-100">
                        <GraficoLineas
                            titulo="Accesos a la API por día"
                            categorias={categorias}
                            series={[
                                { nombre: 'Accesos', color: COLORES.azul, valores: accesos.por_dia.map((d) => d.accesos) },
                                { nombre: 'Denegados', color: COLORES.rojo, valores: accesos.por_dia.map((d) => d.accesos_denegados), punteada: true },
                            ]}
                        />
                    </Tarjeta>
                </div>
            </div>

            <div className="row g-3">
                <div className="col-lg-6">
                    <Tarjeta titulo="Páginas más visitadas" className="h-100">
                        <GraficoBarras
                            titulo="Páginas más visitadas"
                            vacio="Aún no hay visitas registradas."
                            datos={accesos.paginas_mas_visitadas.map((p) => ({ etiqueta: p.ruta, valor: p.total }))}
                        />
                    </Tarjeta>
                </div>
                <div className="col-lg-6">
                    <Tarjeta titulo="Recursos más accedidos" className="h-100">
                        <GraficoBarras
                            titulo="Recursos de la API más accedidos"
                            color={COLORES.turquesa}
                            vacio="Aún no hay accesos registrados."
                            datos={accesos.recursos_mas_accedidos.map((r) => ({ etiqueta: r.recurso, valor: r.total }))}
                        />
                    </Tarjeta>
                </div>
            </div>
        </section>
    );
}
