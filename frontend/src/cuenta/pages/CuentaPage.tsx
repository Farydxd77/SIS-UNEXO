import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/auth/hooks/useAuth';
import { Alerta, Cargando } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { useConsulta } from '@/shared/hooks/useConsulta';
import { cuentaApi } from '@/cuenta/api';

interface FormularioTelefono extends Record<string, string> {
    telefono: string;
}

/** "Mi perfil": mismo diseno que perfil/show.blade.php. Solo se edita el telefono. */
export function CuentaPage() {
    const { refrescar } = useAuth();
    const navegar = useNavigate();
    const { datos: cuenta, cargando, error, recargar } = useConsulta('cuenta', () => cuentaApi.ver(), []);
    const [formulario, setFormulario] = useState<FormularioTelefono>({ telefono: '' });
    const [errores, setErrores] = useState<Errores<FormularioTelefono>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [guardando, setGuardando] = useState(false);

    useEffect(() => {
        setFormulario({ telefono: cuenta?.telefono ?? '' });
    }, [cuenta]);

    const guardar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados = validar(formulario, { telefono: [reglas.requerido('El teléfono'), reglas.maximo('El teléfono', 30)] });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setGuardando(true);
        try {
            await cuentaApi.actualizarTelefono(formulario.telefono.trim());
            recargar();
            await refrescar();
            navegar('/perfil', { replace: true, state: { exito: 'Teléfono actualizado.' } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
        } finally {
            setGuardando(false);
        }
    };

    if (cargando && !cuenta) {
        return <Cargando />;
    }

    if (error || !cuenta) {
        return <Alerta tipo="peligro">{error ?? 'No se pudo cargar tu perfil.'}</Alerta>;
    }

    return (
        <div className="row justify-content-center">
            <div className="col-lg-8">
                <div className="encabezado-pagina">
                    <div>
                        <div className="antetitulo">Mi cuenta</div>
                        <h2 className="text-unexo mb-0">Mi perfil</h2>
                    </div>
                </div>

                <div className="card shadow-sm mb-3">
                    <div className="card-header bg-white fw-semibold">Datos oficiales</div>
                    <div className="card-body">
                        <div className="alert alert-secondary small mb-3">
                            Estos datos salen en los certificados, así que solo el administrador puede modificarlos. Si algo está mal, avísale.
                        </div>
                        <dl className="row mb-0">
                            <dt className="col-sm-4 text-secondary">Nombres</dt>
                            <dd className="col-sm-8">{cuenta.nombre}</dd>

                            <dt className="col-sm-4 text-secondary">Apellidos</dt>
                            <dd className="col-sm-8">{cuenta.apellidos}</dd>

                            <dt className="col-sm-4 text-secondary">Documento</dt>
                            <dd className="col-sm-8">{cuenta.documento}</dd>

                            <dt className="col-sm-4 text-secondary">Correo institucional</dt>
                            <dd className="col-sm-8">{cuenta.correo_institucional ?? '--'}</dd>

                            <dt className="col-sm-4 text-secondary">Correo personal</dt>
                            <dd className="col-sm-8">{cuenta.email}</dd>

                            <dt className="col-sm-4 text-secondary">Roles</dt>
                            <dd className="col-sm-8">
                                {cuenta.rol && <span className="badge text-bg-primary">{cuenta.rol.charAt(0).toUpperCase() + cuenta.rol.slice(1)}</span>}
                            </dd>
                        </dl>
                    </div>
                </div>

                <div className="card shadow-sm mb-3">
                    <div className="card-header bg-white fw-semibold">Lo que sí puedes editar</div>
                    <div className="card-body">
                        {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}
                        <form onSubmit={guardar} noValidate className="row g-2 align-items-end">
                            <div className="col-md-8">
                                <label htmlFor="telefono" className="form-label">
                                    Teléfono
                                </label>
                                <input
                                    type="text"
                                    name="telefono"
                                    id="telefono"
                                    required
                                    maxLength={30}
                                    autoComplete="tel"
                                    value={formulario.telefono}
                                    onChange={(e) => setFormulario({ telefono: e.target.value })}
                                    aria-invalid={Boolean(errores.telefono)}
                                    aria-describedby={errores.telefono ? 'telefono-error' : undefined}
                                    className={`form-control ${errores.telefono ? 'is-invalid' : ''}`}
                                />
                                {errores.telefono && (
                                    <div id="telefono-error" className="invalid-feedback">
                                        {errores.telefono}
                                    </div>
                                )}
                            </div>
                            <div className="col-md-4">
                                <button type="submit" className="btn btn-unexo w-100" disabled={guardando}>
                                    {guardando && <span className="spinner-border spinner-border-sm me-2" aria-hidden />}
                                    Guardar teléfono
                                </button>
                            </div>
                        </form>
                    </div>
                </div>

                <div className="card shadow-sm">
                    <div className="card-body d-flex justify-content-between align-items-center">
                        <span>Contraseña</span>
                        <Link to="/password/cambio" className="btn btn-outline-primary btn-sm">
                            Cambiar contraseña
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}
