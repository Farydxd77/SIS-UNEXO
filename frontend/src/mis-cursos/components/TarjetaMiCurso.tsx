import { Link } from 'react-router-dom';
import { fechaDmy } from '@/mis-cursos/api';
import type { Curso } from '@/mis-cursos/tipos';
import { CursoTarjeta } from './CursoTarjeta';

/** GrupoPolicy: el alumno solo abre el curso con matricula vigente; el docente, siempre el suyo. */
export function urlDelCurso(curso: Curso): string | null {
    return curso.matricula === null || curso.matricula.vigente ? `/grupos/${curso.grupo.id}` : null;
}

/** Tarjeta de un curso del usuario (alumno o docente), como en Moodle (mis-cursos/tarjeta). */
export function TarjetaMiCurso({ curso }: { curso: Curso }) {
    const { grupo, matricula } = curso;
    const url = urlDelCurso(curso);
    // La API solo entrega el enlace al docente o al alumno con matricula activa.
    const meet = grupo.enlace_meet !== null && curso.momento !== 'pasados';

    const menu =
        url || meet || matricula === null ? (
            <>
                {url && (
                    <li>
                        <Link className="dropdown-item" to={url}>
                            <i className="bi bi-box-arrow-in-right me-2" />
                            Ir al curso
                        </Link>
                    </li>
                )}
                {meet && (
                    <li>
                        <a className="dropdown-item" href={grupo.enlace_meet ?? undefined} target="_blank" rel="noopener">
                            <i className="bi bi-camera-video me-2" />
                            Entrar a clase (Meet)
                        </a>
                    </li>
                )}
                {matricula === null && (
                    <li>
                        <Link className="dropdown-item" to={`/grupos/${grupo.id}/notas`}>
                            <i className="bi bi-pencil-square me-2" />
                            Calificar
                        </Link>
                    </li>
                )}
            </>
        ) : null;

    return (
        <CursoTarjeta semilla={grupo.modulo_id} categoria={curso.categoria} nombre={grupo.modulo} url={url} progreso={curso.progreso} menu={menu}>
            {matricula === null ? (
                <span className="badge text-bg-light border me-1">Docente</span>
            ) : (
                matricula.resultado && (
                    <span className={`badge text-bg-${matricula.resultado_color} me-1`}>
                        {matricula.resultado_etiqueta} &middot; {matricula.nota_final}
                    </span>
                )
            )}
            {fechaDmy(grupo.fecha_inicio, true)} - {fechaDmy(grupo.fecha_fin, true)}
        </CursoTarjeta>
    );
}
