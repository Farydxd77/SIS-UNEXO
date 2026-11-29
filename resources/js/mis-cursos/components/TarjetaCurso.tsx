import { Link } from 'react-router-dom';
import { Insignia, Tarjeta } from '@/components';
import { formatearFecha } from '@/lib/formato';
import type { Curso } from '@/mis-cursos/tipos';

const MOMENTOS: Record<Curso['momento'], string> = {
    'en-progreso': 'En progreso',
    futuros: 'Próximo',
    pasados: 'Terminado',
};

/** Tarjeta de un curso (como en Moodle): modulo, fechas, avance y estado de la matricula. */
export function TarjetaCurso({ curso, comoDocente = false }: { curso: Curso; comoDocente?: boolean }) {
    const { grupo, matricula } = curso;

    return (
        <Tarjeta className="flex flex-col">
            <div className="mb-2 flex flex-wrap items-center gap-2">
                <Insignia tono={curso.momento === 'en-progreso' ? 'primario' : 'neutro'}>{MOMENTOS[curso.momento]}</Insignia>
                {matricula && (
                    <Insignia tono={matricula.estado === 'activa' ? 'exito' : matricula.estado === 'reservada' ? 'aviso' : 'neutro'}>
                        {matricula.estado_etiqueta}
                    </Insignia>
                )}
                {comoDocente && <Insignia tono="primario">Docente</Insignia>}
            </div>

            <p className="text-xs font-semibold uppercase tracking-wide text-texto-suave">{curso.categoria}</p>
            <h3 className="text-lg font-bold">
                <Link to={`/grupos/${grupo.id}`} className="hover:text-primario hover:underline">
                    {grupo.nombre}
                </Link>
            </h3>

            <dl className="mt-2 space-y-1 text-sm">
                <div className="flex gap-1">
                    <dt className="text-texto-suave">Fechas:</dt>
                    <dd>
                        {formatearFecha(grupo.fecha_inicio)} al {formatearFecha(grupo.fecha_fin)}
                    </dd>
                </div>
                <div className="flex gap-1">
                    <dt className="text-texto-suave">Horario:</dt>
                    <dd>{grupo.horarios.length ? grupo.horarios.join(', ') : 'Sin horario'}</dd>
                </div>
                {!comoDocente && (
                    <div className="flex gap-1">
                        <dt className="text-texto-suave">Docente:</dt>
                        <dd>{grupo.docente ?? 'Sin asignar'}</dd>
                    </div>
                )}
                {matricula?.nota_final !== null && matricula?.nota_final !== undefined && (
                    <div className="flex gap-1">
                        <dt className="text-texto-suave">Nota:</dt>
                        <dd className={matricula.resultado === 'aprobado' ? 'font-semibold text-exito' : 'font-semibold text-peligro'}>
                            {matricula.nota_final} · {matricula.resultado_etiqueta}
                        </dd>
                    </div>
                )}
            </dl>

            <div className="mt-auto pt-4">
                <div className="mb-1 flex justify-between text-xs text-texto-suave">
                    <span>Avance</span>
                    <span>{curso.progreso}%</span>
                </div>
                <div
                    className="h-2 overflow-hidden rounded-full bg-superficie-2"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={curso.progreso}
                    aria-label={`Avance de ${grupo.nombre}`}
                >
                    <div className="h-full bg-primario" style={{ width: `${curso.progreso}%` }} />
                </div>
            </div>
        </Tarjeta>
    );
}
