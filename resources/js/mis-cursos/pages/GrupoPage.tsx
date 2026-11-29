import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Boton, Cargando, Insignia, Tabla, Tarjeta, type Columna } from '@/components';
import { formatearFecha } from '@/lib/formato';
import { cursosApi } from '@/mis-cursos/api';
import type { AlumnoDelGrupo } from '@/mis-cursos/tipos';
import { EncabezadoPagina } from '@/shared/components/EncabezadoPagina';
import { useConsulta } from '@/shared/hooks/useConsulta';

const columnas: Columna<AlumnoDelGrupo>[] = [
    {
        titulo: 'Alumno',
        celda: (a) => (
            <div>
                <p className="font-semibold">{a.nombre_completo}</p>
                <p className="text-xs text-texto-suave">
                    {a.documento ?? '—'} · {a.email}
                </p>
            </div>
        ),
    },
    {
        titulo: 'Estado',
        celda: (a) => <Insignia tono={a.estado === 'activa' ? 'exito' : a.estado === 'anulada' ? 'peligro' : a.estado === 'reservada' ? 'aviso' : 'neutro'}>{a.estado_etiqueta}</Insignia>,
    },
    {
        titulo: 'Nota',
        className: 'text-right',
        celda: (a) =>
            a.nota_final !== null ? (
                <span className={a.resultado === 'aprobado' ? 'text-exito' : 'text-peligro'}>
                    {a.nota_final} · {a.resultado_etiqueta}
                </span>
            ) : (
                '—'
            ),
    },
];

/** Detalle de un grupo: informacion, horarios, Meet y alumnos (segun GrupoPolicy). */
export function GrupoPage() {
    const { id = '' } = useParams();
    const navegar = useNavigate();
    const { datos: grupo, cargando, error } = useConsulta(() => cursosApi.grupo(id), [id]);

    if (cargando) {
        return <Cargando />;
    }

    if (error || !grupo) {
        return (
            <div className="space-y-4">
                <Alerta tipo="peligro">{error ?? 'No encontramos el grupo.'}</Alerta>
                <Boton variante="secundario" onClick={() => navegar('/mis-cursos')}>
                    Volver a mis cursos
                </Boton>
            </div>
        );
    }

    return (
        <>
            <EncabezadoPagina
                titulo={grupo.nombre}
                descripcion={grupo.categoria}
                acciones={
                    <div className="flex flex-wrap gap-2">
                        {grupo.puede_registrar_notas && (
                            <Link to={`/grupos/${grupo.id}/notas`} className="inline-flex items-center rounded-tema bg-primario px-4 py-2 font-semibold text-primario-texto hover:opacity-90">
                                Registrar notas
                            </Link>
                        )}
                        <Boton variante="secundario" onClick={() => navegar(-1)}>
                            Volver
                        </Boton>
                    </div>
                }
            />

            <div className="grid gap-4 lg:grid-cols-5">
                <div className="space-y-4 lg:col-span-2">
                    <Tarjeta titulo="Información" acciones={<Insignia tono="primario">{grupo.estado_etiqueta}</Insignia>}>
                        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                            <dt className="text-texto-suave">Módulo</dt>
                            <dd>
                                {grupo.modulo.nombre} ({grupo.modulo.codigo}, {grupo.modulo.horas} h)
                            </dd>
                            <dt className="text-texto-suave">Docente</dt>
                            <dd>{grupo.docente ?? 'Sin asignar'}</dd>
                            <dt className="text-texto-suave">Fechas</dt>
                            <dd>
                                {formatearFecha(grupo.fecha_inicio)} al {formatearFecha(grupo.fecha_fin)}
                            </dd>
                            <dt className="text-texto-suave">Inscritos</dt>
                            <dd>
                                {grupo.inscritos}
                                {grupo.cupo_maximo ? ` de ${grupo.cupo_maximo}` : ''}
                            </dd>
                            <dt className="text-texto-suave">Requisitos</dt>
                            <dd>{grupo.modulo.requisitos || 'Ninguno'}</dd>
                            <dt className="text-texto-suave">Meet</dt>
                            <dd className="break-all">
                                {grupo.puede_ver_meet && grupo.enlace_meet ? (
                                    <a href={grupo.enlace_meet} target="_blank" rel="noopener noreferrer" className="text-primario hover:underline">
                                        {grupo.enlace_meet}
                                    </a>
                                ) : grupo.puede_ver_meet ? (
                                    <span className="text-texto-suave">Sin registrar</span>
                                ) : (
                                    <span className="text-texto-suave">Disponible con tu matrícula activa</span>
                                )}
                            </dd>
                        </dl>
                    </Tarjeta>

                    <Tarjeta titulo="Horario">
                        {grupo.horarios.length === 0 ? (
                            <p className="text-texto-suave">Sin horario definido.</p>
                        ) : (
                            <ul className="space-y-1 text-sm">
                                {grupo.horarios.map((h) => (
                                    <li key={`${h.dia}-${h.hora_inicio}`} className="flex justify-between gap-2">
                                        <span className="font-semibold">{h.dia}</span>
                                        <span>
                                            {h.hora_inicio} – {h.hora_fin}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Tarjeta>

                    {grupo.mi_matricula && (
                        <Tarjeta titulo="Mi matrícula">
                            <p>
                                Estado: <strong>{grupo.mi_matricula.estado_etiqueta}</strong>
                            </p>
                            <p>
                                Nota final:{' '}
                                <strong>
                                    {grupo.mi_matricula.nota_final !== null ? `${grupo.mi_matricula.nota_final} · ${grupo.mi_matricula.resultado_etiqueta}` : 'Todavía sin nota'}
                                </strong>
                            </p>
                            <p className="mt-1 text-sm text-texto-suave">Se aprueba con {grupo.nota_minima} o más.</p>
                        </Tarjeta>
                    )}
                </div>

                <div className="lg:col-span-3">
                    {grupo.puede_ver_alumnos ? (
                        <Tarjeta titulo={`Alumnos (${grupo.alumnos.length})`}>
                            <Tabla columnas={columnas} filas={grupo.alumnos} clave={(a) => a.matricula_id} vacio="Todavía no hay alumnos inscritos." />
                        </Tarjeta>
                    ) : (
                        <Tarjeta titulo="Alumnos">
                            <p className="text-texto-suave">La lista de alumnos solo la ven el docente del grupo y la administración.</p>
                        </Tarjeta>
                    )}
                </div>
            </div>
        </>
    );
}
