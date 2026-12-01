import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alerta, Cargando } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { rolesApi } from '@/usuarios/api';
import type { DatosRol } from '@/usuarios/tipos';

/**
 * Replica roles/create.blade.php y roles/edit.blade.php (con roles/campos.blade.php).
 * /roles/nuevo crea; /roles/:id/editar edita.
 */
export function RolFormularioPage() {
    const { id } = useParams();
    const editando = id !== undefined;
    const navegar = useNavigate();

    const { datos: rol, cargando, error: errorCarga } = useConsulta('roles.detalle', () => (editando ? rolesApi.obtener(Number(id)) : Promise.resolve(null)), [id]);

    const [datos, setDatos] = useState<DatosRol>({ nombre: '', descripcion: '' });
    const [errores, setErrores] = useState<Errores<DatosRol>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    useEffect(() => {
        setDatos({ nombre: rol?.nombre ?? '', descripcion: rol?.descripcion ?? '' });
    }, [rol]);

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(datos, {
            nombre: [reglas.requerido('El nombre del rol'), reglas.maximo('El nombre del rol', 50)],
            descripcion: [reglas.maximo('La descripción', 255)],
        });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            const respuesta = editando ? await rolesApi.actualizar(Number(id), datos) : await rolesApi.crear(datos);
            navegar('/roles', { state: { exito: respuesta.message } });
        } catch (e) {
            const delServidor = erroresDeCampo(e) as Errores<DatosRol>;
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
        } finally {
            setEnviando(false);
        }
    };

    if (errorCarga) {
        return <Alerta tipo="peligro">{errorCarga}</Alerta>;
    }
    if (editando && (cargando || !rol)) {
        return <Cargando />;
    }

    return (
        <div className="row justify-content-center">
            <div className="col-lg-6">
                <div className="card shadow-sm">
                    <div className="card-header bg-white">
                        <h4 className="mb-0">{editando ? `Editar: ${rol?.nombre}` : 'Nuevo rol'}</h4>
                    </div>
                    <div className="card-body">
                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                        <form onSubmit={alEnviar} noValidate>
                            <div className="mb-3">
                                <label htmlFor="nombre" className="form-label">
                                    Nombre del rol <span className="text-danger">*</span>
                                </label>
                                <input
                                    type="text"
                                    className={`form-control ${errores.nombre ? 'is-invalid' : ''}`}
                                    id="nombre"
                                    name="nombre"
                                    value={datos.nombre}
                                    onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
                                    required
                                />
                                {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
                                <div className="form-text">En minusculas y en singular: estudiante, docente, administrador.</div>
                            </div>

                            <div className="mb-3">
                                <label htmlFor="descripcion" className="form-label">
                                    Descripción <span className="text-secondary small">(opcional)</span>
                                </label>
                                <textarea
                                    className={`form-control ${errores.descripcion ? 'is-invalid' : ''}`}
                                    id="descripcion"
                                    name="descripcion"
                                    rows={2}
                                    value={datos.descripcion}
                                    onChange={(e) => setDatos({ ...datos, descripcion: e.target.value })}
                                />
                                {errores.descripcion && <div className="invalid-feedback">{errores.descripcion}</div>}
                            </div>

                            <div className="d-flex gap-2">
                                <button type="submit" className="btn btn-primary" disabled={enviando}>
                                    {editando ? 'Actualizar' : 'Guardar'}
                                </button>
                                <Link to="/roles" className="btn btn-outline-secondary">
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
