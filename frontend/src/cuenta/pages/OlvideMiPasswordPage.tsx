import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alerta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { cuentaApi } from '@/cuenta/api';

interface Formulario extends Record<string, string> {
    email: string;
}

/** "¿Olvidaste tu contraseña?" (publica): mismo diseno que auth/password-olvidada.blade.php. */
export function OlvideMiPasswordPage() {
    const [datos, setDatos] = useState<Formulario>({ email: '' });
    const [errores, setErrores] = useState<Errores<Formulario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
    const [exito, setExito] = useState<string | null>(null);
    const [enviando, setEnviando] = useState(false);

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);
        setExito(null);

        const encontrados = validar(datos, {
            email: [reglas.requerido('El correo'), reglas.correo(), reglas.maximo('El correo', 255)],
        });
        setErrores(encontrados);
        if (hayErrores(encontrados)) {
            return;
        }

        setEnviando(true);
        try {
            setExito(await cuentaApi.solicitarEnlace(datos.email.trim()));
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
        } finally {
            setEnviando(false);
        }
    };

    return (
        <div className="row justify-content-center py-lg-4">
            <div className="col-sm-10 col-md-7 col-lg-5 col-xl-4">
                <div className="card p-3 p-md-4">
                    <div className="text-center mb-4">
                        <span className="logo-unexo">
                            <i className="bi bi-mortarboard-fill birrete" />
                            <span className="marca" style={{ fontSize: '2.2rem' }}>
                                unexo
                            </span>
                        </span>
                        <h1 className="mt-3 mb-1" style={{ fontSize: '1.6rem' }}>
                            ¿Olvidaste tu contraseña?
                        </h1>
                        <div className="small text-secondary">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva.</div>
                    </div>

                    {exito && <Alerta tipo="exito">{exito}</Alerta>}
                    {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                    <form onSubmit={alEnviar} noValidate>
                        <div className="mb-3">
                            <label htmlFor="email" className="form-label visually-hidden">
                                Correo
                            </label>
                            <input
                                type="email"
                                className={`form-control form-control-lg ${errores.email ? 'is-invalid' : ''}`}
                                id="email"
                                name="email"
                                placeholder="Correo"
                                autoComplete="email"
                                value={datos.email}
                                onChange={(e) => setDatos({ email: e.target.value })}
                                aria-invalid={Boolean(errores.email)}
                                aria-describedby={errores.email ? 'email-error' : undefined}
                                required
                                autoFocus
                            />
                            {errores.email && (
                                <div id="email-error" className="invalid-feedback">
                                    {errores.email}
                                </div>
                            )}
                        </div>

                        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando}>
                            {enviando && <span className="spinner-border spinner-border-sm me-2" aria-hidden />}
                            Enviar enlace
                        </button>
                    </form>

                    <hr className="my-4" />
                    <p className="small text-center mb-0">
                        <Link to="/login">Volver a iniciar sesión</Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
