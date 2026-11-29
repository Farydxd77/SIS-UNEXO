import { Link } from 'react-router-dom';
import type { ItemMenu } from '@/api/tipos';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Tarjeta } from '@/components';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { analiticaApi } from '@/analitica/api';
import { formatearNumero, TarjetaKpi } from '@/analitica/components';

/** Atajos destacados por rol: [ruta, texto de ayuda]. */
const DESTACADOS: Record<string, [string, string][]> = {
    docente: [
        ['/mis-cursos', 'Revisa tus grupos, horarios y registra las notas.'],
        ['/oferta', 'Consulta los programas y módulos abiertos.'],
    ],
    estudiante: [
        ['/mis-cursos', 'Tus clases, enlaces de Meet y calificaciones.'],
        ['/oferta', 'Descubre programas y módulos para inscribirte.'],
        ['/pagos', 'Tus pagos, planes y métodos de pago.'],
    ],
};

/** Pantalla de bienvenida: resumen segun el rol y accesos a lo que puede usar. */
export function InicioPage() {
    const { usuario, menu, tienePermiso } = useAuth();
    const esGestor = tienePermiso('analitica.ver');
    const accesos = menu.filter((item) => item.ruta !== '/');
    const rol = usuario?.roles.includes('docente') ? 'docente' : 'estudiante';
    const destacados = esGestor
        ? []
        : (DESTACADOS[rol] ?? [])
              .map(([ruta, ayuda]) => ({ item: accesos.find((a) => a.ruta === ruta), ayuda }))
              .filter((d): d is { item: ItemMenu; ayuda: string } => Boolean(d.item));
    const resto = accesos.filter((item) => !destacados.some((d) => d.item.ruta === item.ruta));

    return (
        <>
            <EncabezadoPagina
                titulo={`¡Hola, ${usuario?.nombre ?? ''}!`}
                descripcion={esGestor ? 'Así va la plataforma hoy.' : '¿Qué quieres hacer hoy?'}
            />

            {esGestor && <ResumenGestor />}

            {destacados.length > 0 && (
                <section aria-labelledby="titulo-destacados" className="mb-8">
                    <h2 id="titulo-destacados" className="sr-only">
                        Accesos principales
                    </h2>
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {destacados.map(({ item, ayuda }) => (
                            <Link key={item.ruta} to={item.ruta} className="group rounded-tema focus-visible:outline-2 focus-visible:outline-primario">
                                <div className="flex h-full items-start gap-4 rounded-tema border border-primario/40 bg-superficie p-5 shadow-sm transition group-hover:border-primario">
                                    <span className="text-4xl" aria-hidden>
                                        {item.icono}
                                    </span>
                                    <span>
                                        <span className="block text-lg font-bold text-texto group-hover:text-primario">{item.texto}</span>
                                        <span className="mt-1 block text-sm text-texto-suave">{ayuda}</span>
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            <section aria-labelledby="titulo-accesos">
                <h2 id="titulo-accesos" className={destacados.length > 0 || esGestor ? 'mb-3 text-lg font-bold text-texto' : 'sr-only'}>
                    {esGestor ? 'Administración' : 'Más opciones'}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {resto.map((item) => (
                        <Link key={item.ruta} to={item.ruta} className="group rounded-tema focus-visible:outline-2 focus-visible:outline-primario">
                            <Tarjeta className="h-full transition group-hover:border-primario">
                                <p className="text-3xl" aria-hidden>
                                    {item.icono}
                                </p>
                                <p className="mt-2 font-bold text-texto group-hover:text-primario">{item.texto}</p>
                            </Tarjeta>
                        </Link>
                    ))}
                </div>
            </section>
        </>
    );
}

/** KPIs rapidos para quien ve las estadisticas (administrador). */
function ResumenGestor() {
    const { datos, cargando, error } = useConsulta(() => analiticaApi.resumen(), []);

    if (error) {
        return (
            <div className="mb-8">
                <Alerta tipo="aviso">No se pudo cargar el resumen: {error}</Alerta>
            </div>
        );
    }

    const valor = (n: number | undefined) => (cargando || n === undefined ? '…' : formatearNumero(n));
    const hoy = datos?.accesos.por_dia.at(-1);

    return (
        <section aria-label="Resumen rápido" aria-busy={cargando} className="mb-8">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <TarjetaKpi icono="📝" etiqueta="Matrículas vigentes" valor={valor(datos?.kpis.matriculas_vigentes)} tono="exito" />
                <TarjetaKpi icono="🗓️" etiqueta="Grupos en marcha" valor={valor(datos?.kpis.grupos_en_marcha)} tono="aviso" />
                <TarjetaKpi
                    icono="🎯"
                    etiqueta="Ocupación de cupos"
                    valor={cargando || !datos ? '…' : `${datos.negocio.ocupacion_cupos.porcentaje.toLocaleString('es-BO')} %`}
                />
                <TarjetaKpi
                    icono="🔓"
                    etiqueta="Inicios de sesión hoy"
                    valor={valor(hoy?.logins_exitosos)}
                    detalle={hoy ? `${formatearNumero(hoy.logins_fallidos)} intentos fallidos` : undefined}
                    tono={hoy && hoy.logins_fallidos > 0 ? 'peligro' : 'primario'}
                />
            </div>
            <p className="mt-3 text-right text-sm">
                <Link to="/analitica" className="font-semibold text-primario hover:underline">
                    Ver todas las estadísticas →
                </Link>
            </p>
        </section>
    );
}
