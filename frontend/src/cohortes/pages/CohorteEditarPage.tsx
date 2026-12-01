import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { cohortesApi } from '@/cohortes/api';
import { fechaCorta } from '@/cohortes/horarios';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { reglas, validar } from '@/lib/validacion';
import { useConsulta } from '@/shared/hooks/useConsulta';

/** Editar cohorte, como cohortes/edit.blade.php: solo cambia el nombre. */
export function CohorteEditarPage() {
    const id = Number(useParams().id);
    const navegar = useNavigate();
    const { datos, cargando, error } = useConsulta('cohortes.detalle', () => cohortesApi.obtener(id), [id]);
    const [nombre, setNombre] = useState('');
    const [errorNombre, setErrorNombre] = useState<string | undefined>();
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        if (datos) {
            setNombre(datos.data.nombre);
        }
    }, [datos]);

    if (cargando && !datos) {
        return <Cargando />;
    }
    if (error || !datos) {
        return <Alerta tipo="peligro">{error ?? 'No encontramos la cohorte.'}</Alerta>;
    }

    const cohorte = datos.data;

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrado = validar({ nombre }, { nombre: [reglas.requerido('El nombre de la edición'), reglas.maximo('El nombre de la edición', 255)] }).nombre;
        setErrorNombre(encontrado);
        if (encontrado) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = await cohortesApi.renombrar(cohorte.id, nombre);
            navegar(`/cohortes/${cohorte.id}`, { state: { exito: respuesta.mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e).nombre;
            setErrorNombre(delServidor);
            if (!delServidor) {
                setErrorGeneral(mensajeDeError(e));
            }
            setEnviando(false);
        }
    };

    return (
        <div className="row justify-content-center">
            <div className="col-lg-8">
                <div className="card shadow-sm">
                    <div className="card-header bg-white">
                        <h5 className="mb-0">Editar cohorte</h5>
                    </div>
                    <div className="card-body">
                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                        <form onSubmit={alEnviar} noValidate>
                            <div className="mb-3">
                                <label htmlFor="nombre" className="form-label">
                                    Nombre de la edición <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    name="nombre"
                                    id="nombre"
                                    required
                                    className={`form-control ${errorNombre ? 'is-invalid' : ''}`}
                                    value={nombre}
                                    onChange={(e) => setNombre(e.target.value)}
                                />
                                {errorNombre && <div className="invalid-feedback">{errorNombre}</div>}
                            </div>

                            <p className="small text-secondary">
                                Programa: <strong>{cohorte.programa?.nombre}</strong> · inicio {fechaCorta(cohorte.fecha_inicio)}. Las fechas de cada grupo se ajustan desde
                                el propio grupo.
                            </p>

                            <div className="d-flex gap-2">
                                <button type="submit" className="btn btn-unexo" disabled={enviando}>
                                    Guardar
                                </button>
                                <Link to={`/cohortes/${cohorte.id}`} className="btn btn-outline-secondary">
                                    Cancelar
                                </Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
