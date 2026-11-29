import { useMemo } from 'react';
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
    const { datos, cargando, error, recargar } = useConsulta(() => analiticaApi.resumen(), []);
    const pagos = useConsulta(() => (verPagos ? analiticaApi.estadisticasPagos() : Promise.resolve(null)), [verPagos]);

    return (
        <>
            <EncabezadoPagina
                titulo="Estadísticas"
                descripcion="Actividad del negocio y flujo de accesos al sitio."
                acciones={
                    <Boton variante="secundario" onClick={() => { recargar(); pagos.recargar(); }} cargando={cargando}>
                        Actualizar
                    </Boton>
                }
            />

            {cargando && !datos && <Cargando texto="Calculando estadísticas…" />}
            {error && <Alerta tipo="peligro">{error}</Alerta>}

            {datos && (
                <div className="space-y-8">
                    <Kpis datos={datos} />
                    <SeccionNegocio datos={datos} />
                    {pagos.datos && <SeccionIngresos datos={pagos.datos} />}
                    <SeccionAccesos datos={datos} />
                </div>
            )}
        </>
    );
}

function Kpis({ datos }: { datos: ResumenAnalitica }) {
    const { kpis } = datos;

    return (
        <section aria-label="Indicadores clave" className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <TarjetaKpi icono="🧑‍🎓" etiqueta="Usuarios activos" valor={formatearNumero(kpis.usuarios_activos)} />
            <TarjetaKpi icono="📝" etiqueta="Matrículas vigentes" valor={formatearNumero(kpis.matriculas_vigentes)} detalle="Reservadas y activas" tono="exito" />
            <TarjetaKpi icono="🎓" etiqueta="Programas abiertos" valor={formatearNumero(kpis.programas_abiertos)} tono="acento" />
            <TarjetaKpi icono="🗓️" etiqueta="Grupos en marcha" valor={formatearNumero(kpis.grupos_en_marcha)} detalle="Sin finalizar ni cancelar" tono="aviso" />
            <TarjetaKpi icono="👁️" etiqueta="Visitas a páginas" valor={formatearNumero(kpis.visitas_totales)} detalle="Contador histórico" />
        </section>
    );
}

function SeccionNegocio({ datos }: { datos: ResumenAnalitica }) {
    const { negocio } = datos;
    const ocupacion = negocio.ocupacion_cupos;

    return (
        <section aria-labelledby="titulo-negocio" className="space-y-4">
            <h2 id="titulo-negocio" className="text-xl font-bold text-texto">
                Negocio
            </h2>

            <div className="grid gap-4 xl:grid-cols-3">
                <Tarjeta titulo="Matrículas por mes" className="xl:col-span-2">
                    <p className="-mt-2 mb-3 text-sm text-texto-suave">Últimos 12 meses, todas las matrículas registradas.</p>
                    <GraficoColumnas
                        titulo="Matrículas por mes"
                        nombreValor="Matrículas"
                        datos={negocio.matriculas_por_mes.map((m) => ({ etiqueta: etiquetaMes(m.mes), valor: m.total }))}
                    />
                </Tarjeta>

                <Tarjeta titulo="Matrículas por estado">
                    <GraficoDona
                        titulo="Matrículas por estado"
                        unidad="matrículas"
                        datos={negocio.matriculas_por_estado.map((e) => ({ etiqueta: e.etiqueta, valor: e.total }))}
                    />
                </Tarjeta>
            </div>

            <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                <Tarjeta titulo="Inscritos por programa">
                    <p className="-mt-2 mb-3 text-sm text-texto-suave">Estudiantes distintos con matrícula no anulada.</p>
                    <GraficoBarras
                        titulo="Inscritos por programa"
                        vacio="Aún no hay inscritos en programas."
                        datos={negocio.inscritos_por_programa.map((p) => ({ etiqueta: p.programa, detalle: p.codigo, valor: p.total }))}
                    />
                </Tarjeta>

                <Tarjeta titulo="Grupos por estado">
                    <GraficoDona titulo="Grupos por estado" unidad="grupos" datos={negocio.grupos_por_estado.map((e) => ({ etiqueta: e.etiqueta, valor: e.total }))} />
                </Tarjeta>

                <Tarjeta titulo="Cupos y usuarios" className="lg:col-span-2 xl:col-span-1">
                    <Medidor
                        etiqueta="Ocupación de cupos"
                        porcentaje={ocupacion.porcentaje}
                        detalle={`${formatearNumero(ocupacion.inscritos)} de ${formatearNumero(ocupacion.cupo_total)} lugares en ${formatearNumero(ocupacion.grupos)} grupos en marcha`}
                    />
                    <h3 className="mt-6 mb-3 text-sm font-semibold text-texto">Usuarios activos por rol</h3>
                    <GraficoBarras
                        titulo="Usuarios activos por rol"
                        color={COLORES.acento}
                        datos={negocio.usuarios_por_rol.map((r) => ({ etiqueta: NOMBRES_ROL[r.rol] ?? r.rol, valor: r.total }))}
                    />
                </Tarjeta>
            </div>
        </section>
    );
}

function SeccionIngresos({ datos }: { datos: EstadisticasPagos }) {
    const moneda = (valor: number) => formatearMoneda(valor);

    return (
        <section aria-labelledby="titulo-ingresos" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 id="titulo-ingresos" className="text-xl font-bold text-texto">
                    Ingresos
                </h2>
                <Link to="/pagos/administrar" className="text-sm font-semibold text-primario hover:underline">
                    Ver pagos →
                </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <TarjetaKpi icono="💰" etiqueta="Total recaudado" valor={moneda(datos.total_recaudado)} detalle="Pagos aprobados" tono="exito" />
                <TarjetaKpi icono="✅" etiqueta="Tasa de aprobación" valor={`${datos.tasa_aprobacion} %`} detalle={`${formatearNumero(datos.aprobados)} aprobados · ${formatearNumero(datos.rechazados)} rechazados`} />
                <TarjetaKpi icono="⏳" etiqueta="Pendiente en cuotas" valor={moneda(datos.monto_pendiente_cuotas)} detalle={`${formatearNumero(datos.planes.vigentes)} planes vigentes`} tono="aviso" />
                <TarjetaKpi icono="⚠️" etiqueta="Cuotas vencidas" valor={formatearNumero(datos.cuotas_vencidas)} tono="peligro" />
            </div>

            <div className="grid gap-4 xl:grid-cols-3">
                <Tarjeta titulo="Ingresos por mes" className="xl:col-span-2">
                    <GraficoColumnas
                        titulo="Ingresos por mes"
                        nombreValor="Recaudado"
                        color={COLORES.exito}
                        formato={moneda}
                        datos={datos.ingresos_por_mes.map((m) => ({ etiqueta: etiquetaMes(m.mes), valor: m.total }))}
                    />
                </Tarjeta>
                <Tarjeta titulo="Recaudado por método">
                    <GraficoBarras
                        titulo="Recaudado por método de pago"
                        color={COLORES.exito}
                        formato={moneda}
                        datos={datos.por_metodo.map((m) => ({ etiqueta: m.etiqueta, detalle: `${formatearNumero(m.cantidad)} pagos`, valor: m.total }))}
                    />
                </Tarjeta>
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
        <section aria-labelledby="titulo-accesos" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
                <h2 id="titulo-accesos" className="text-xl font-bold text-texto">
                    Accesos <span className="text-base font-normal text-texto-suave">· últimos {accesos.periodo_dias} días</span>
                </h2>
                <Link to="/bitacora" className="text-sm font-semibold text-primario hover:underline">
                    Ver bitácora →
                </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <TarjetaKpi icono="🔓" etiqueta="Inicios de sesión" valor={formatearNumero(totales.exitosos)} tono="exito" />
                <TarjetaKpi icono="🚫" etiqueta="Intentos fallidos" valor={formatearNumero(totales.fallidos)} tono="peligro" />
                <TarjetaKpi icono="📡" etiqueta="Accesos a la API" valor={formatearNumero(totales.accesos)} />
                <TarjetaKpi icono="⛔" etiqueta="Accesos denegados" valor={formatearNumero(totales.denegados)} tono="aviso" />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
                <Tarjeta titulo="Inicios de sesión por día">
                    <GraficoLineas
                        titulo="Inicios de sesión exitosos y fallidos por día"
                        categorias={categorias}
                        series={[
                            { nombre: 'Exitosos', color: COLORES.exito, valores: accesos.por_dia.map((d) => d.logins_exitosos) },
                            { nombre: 'Fallidos', color: COLORES.peligro, valores: accesos.por_dia.map((d) => d.logins_fallidos), punteada: true },
                        ]}
                    />
                </Tarjeta>
                <Tarjeta titulo="Accesos por día">
                    <GraficoLineas
                        titulo="Accesos a la API por día"
                        categorias={categorias}
                        series={[
                            { nombre: 'Accesos', color: COLORES.primario, valores: accesos.por_dia.map((d) => d.accesos) },
                            { nombre: 'Denegados', color: COLORES.aviso, valores: accesos.por_dia.map((d) => d.accesos_denegados), punteada: true },
                        ]}
                    />
                </Tarjeta>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <Tarjeta titulo="Páginas más visitadas">
                    <GraficoBarras
                        titulo="Páginas más visitadas"
                        vacio="Aún no hay visitas registradas."
                        datos={accesos.paginas_mas_visitadas.map((p) => ({ etiqueta: p.ruta, valor: p.total }))}
                    />
                </Tarjeta>
                <Tarjeta titulo="Recursos más accedidos">
                    <GraficoBarras
                        titulo="Recursos de la API más accedidos"
                        color={COLORES.acento}
                        vacio="Aún no hay accesos registrados."
                        datos={accesos.recursos_mas_accedidos.map((r) => ({ etiqueta: r.recurso, valor: r.total }))}
                    />
                </Tarjeta>
            </div>
        </section>
    );
}
