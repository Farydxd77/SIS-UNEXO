import { isAxiosError } from 'axios';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { erroresDeCampo } from '@/lib/errores';
import { cursosApi, mensajeDelServidor } from '@/mis-cursos/api';
import type { Planilla } from '@/mis-cursos/tipos';

/** RN 4.11: nota entre 0 y 100, hasta 2 decimales. Vacio = todavia sin cargar. */
function validarNota(valor: string): string | null {
    const limpio = valor.trim();
    if (limpio === '') {
        return null;
    }
    if (!/^\d+(\.\d{1,2})?$/.test(limpio)) {
        return 'La nota debe ser un número con hasta 2 decimales.';
    }
    const nota = Number(limpio);

    return nota < 0 || nota > 100 ? 'Cada nota debe estar entre 0 y 100.' : null;
}

/** Planilla de notas del grupo (notas/edit): el docente carga las activas; el admin tambien corrige finalizadas. */
export function NotasPage() {
    const { id = '' } = useParams();
    const navegar = useNavigate();
    const ubicacion = useLocation();
    const [planilla, setPlanilla] = useState<Planilla | null>(null);
    const [notas, setNotas] = useState<Record<number, string>>({});
    const [errores, setErrores] = useState<Record<string, string>>({});
    const [errorCarga, setErrorCarga] = useState<string | null>(null);
    const [version, setVersion] = useState(0);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        let vigente = true;
        cursosApi
            .planilla(id)
            .then((datos) => {
                if (!vigente) {
                    return;
                }
                setPlanilla(datos);
                setNotas(Object.fromEntries(datos.matriculas.map((m) => [m.id, m.nota_final !== null ? String(m.nota_final) : ''])));
                setErrores({});
            })
            .catch((error) => {
                if (!vigente) {
                    return;
                }
                // Como el original: si el grupo no admite notas, vuelve al grupo con el motivo.
                if (isAxiosError(error) && error.response?.status === 422) {
                    navegar(`/grupos/${id}`, { replace: true, state: { error: mensajeDelServidor(error) } });
                    return;
                }
                setErrorCarga(mensajeDelServidor(error));
            });

        return () => {
            vigente = false;
        };
    }, [id, version, navegar]);

    const alGuardar = async (evento: FormEvent) => {
        evento.preventDefault();
        if (!planilla) {
            return;
        }

        const editables = planilla.matriculas.filter((m) => m.editable);
        const encontrados: Record<string, string> = {};
        for (const m of editables) {
            const mensaje = validarNota(notas[m.id] ?? '');
            if (mensaje) {
                encontrados[`notas.${m.id}`] = mensaje;
            }
        }
        setErrores(encontrados);
        if (Object.keys(encontrados).length > 0) {
            return;
        }

        const envio = Object.fromEntries(
            editables.map((m) => {
                const valor = (notas[m.id] ?? '').trim();
                return [m.id, valor === '' ? null : Number(valor)];
            }),
        );

        setGuardando(true);
        try {
            const resultado = await cursosApi.guardarNotas(id, envio);
            navegar(ubicacion.pathname, { replace: true, state: { exito: resultado.message } });
            setVersion((v) => v + 1);
        } catch (error) {
            const delServidor = erroresDeCampo(error);
            setErrores(Object.keys(delServidor).length > 0 ? delServidor : { general: mensajeDelServidor(error) });
        } finally {
            setGuardando(false);
        }
    };

    if (errorCarga) {
        return <Alerta tipo="peligro">{errorCarga}</Alerta>;
    }

    if (!planilla) {
        return <Cargando />;
    }

    const listaErrores = [...new Set(Object.values(errores))];

    return (
        <>
            <div className="d-flex flex-wrap gap-2 justify-content-between align-items-start mb-3">
                <div>
                    <h2 className="text-unexo mb-0">Notas &middot; {planilla.grupo.nombre}</h2>
                    <span className="text-secondary">
                        Docente: {planilla.grupo.docente ?? 'sin asignar'} &middot; nota mínima de aprobación: {planilla.nota_minima}
                    </span>
                </div>
                <Link to={`/grupos/${planilla.grupo.id}`} className="btn btn-outline-secondary">
                    Volver al grupo
                </Link>
            </div>

            {listaErrores.length > 0 && (
                <div className="alert alert-danger" role="alert">
                    <ul className="mb-0">
                        {listaErrores.map((mensaje) => (
                            <li key={mensaje}>{mensaje}</li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="alert alert-info small">
                Carga la nota (0 a 100) de cada alumno con matrícula activa. El resultado se calcula solo. Cuando todas las notas esten cargadas, las matrículas pasan a{' '}
                <strong>finalizada</strong>.{planilla.es_admin && ' Como administrador también puedes corregir notas ya finalizadas.'}
            </div>

            <form onSubmit={alGuardar} noValidate>
                <div className="card shadow-sm mb-3">
                    <div className="table-responsive">
                        <table className="table tabla-compacta align-middle mb-0">
                            <thead className="table-light">
                                <tr>
                                    <th>Alumno</th>
                                    <th>Estado</th>
                                    <th style={{ width: '9rem' }}>Nota</th>
                                    <th>Resultado</th>
                                </tr>
                            </thead>
                            <tbody>
                                {planilla.matriculas.map((matricula) => (
                                    <tr key={matricula.id}>
                                        <td>
                                            <div className="fw-semibold">{matricula.nombre_completo}</div>
                                            <div className="small text-secondary">{matricula.documento}</div>
                                        </td>
                                        <td>
                                            <span className={`badge text-bg-${matricula.estado_color}`}>{matricula.estado_etiqueta}</span>
                                        </td>
                                        <td>
                                            {matricula.editable ? (
                                                <>
                                                    <input
                                                        type="number"
                                                        name={`notas[${matricula.id}]`}
                                                        min={0}
                                                        max={100}
                                                        step="0.01"
                                                        aria-label={`Nota de ${matricula.nombre_completo}`}
                                                        value={notas[matricula.id] ?? ''}
                                                        onChange={(e) => setNotas((n) => ({ ...n, [matricula.id]: e.target.value }))}
                                                        className={`form-control form-control-sm ${errores[`notas.${matricula.id}`] ? 'is-invalid' : ''}`}
                                                    />
                                                    {errores[`notas.${matricula.id}`] && <div className="invalid-feedback">{errores[`notas.${matricula.id}`]}</div>}
                                                </>
                                            ) : (
                                                (matricula.nota_final ?? '--')
                                            )}
                                        </td>
                                        <td>
                                            {matricula.resultado_etiqueta ? (
                                                <span className={`badge text-bg-${matricula.resultado_color}`}>{matricula.resultado_etiqueta}</span>
                                            ) : (
                                                <span className="text-secondary small">pendiente</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {planilla.matriculas.length === 0 && (
                                    <tr>
                                        <td colSpan={4} className="text-center text-secondary py-4">
                                            No hay alumnos con matrícula activa en este grupo.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {planilla.matriculas.length > 0 && (
                    <button type="submit" className="btn btn-unexo" disabled={guardando}>
                        Guardar notas
                    </button>
                )}
            </form>
        </>
    );
}
