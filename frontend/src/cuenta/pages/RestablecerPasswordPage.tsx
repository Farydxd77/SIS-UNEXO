import { useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alerta } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { cuentaApi, erroresPasswordNueva } from '@/cuenta/api';

interface Formulario extends Record<string, string> {
    email: string;
    password: string;
    password_confirmation: string;
}

/**
 * Contraseña nueva desde el enlace del correo (publica):
 * mismo diseno que auth/password-restablecer.blade.php.
 */
export function RestablecerPasswordPage() {
    const { token = '' } = useParams();
    const [parametros] = useSearchParams();
    const navegar = useNavigate();
    const [datos, setDatos] = useState<Formulario>({ email: parametros.get('email') ?? '', password: '', password_confirmation: '' });
    const [errores, setErrores] = useState<Errores<Formulario>>({});
    const [errorGeneral, setErrorGeneral] = useState<string | null>(token ? null : 'El enlace no es válido. Pide uno nuevo.');
    const [enviando, setEnviando] = useState(false);

    const alEnviar = async (evento: FormEvent) => {
        evento.preventDefault();
        setErrorGeneral(null);

        const encontrados: Errores<Formulario> = {
            ...validar(datos, { email: [reglas.requerido('El correo'), reglas.correo(), reglas.maximo('El correo', 255)] }),
            ...erroresPasswordNueva(datos.password, datos.password_confirmation),
        };
        setErrores(encontrados);
        if (hayErrores(encontrados) || !token) {
            return;
        }

        setEnviando(true);
        try {
            const mensaje = await cuentaApi.restablecer({ ...datos, email: datos.email.trim(), token });
            navegar('/login', { replace: true, state: { mensaje } });
        } catch (e) {
            const delServidor = erroresDeCampo(e);
            setErrores(delServidor);
            if (!hayErrores(delServidor)) {
                setErrorGeneral(mensajeDeError(e));
            }
            setEnviando(false);
        }
    };

    const error = (nombre: keyof Formulario) =>
        errores[nombre] && (
            <div id={`${nombre}-error`} className="invalid-feedback">
                {errores[nombre]}
            </div>
        );

    const atributosDeError = (nombre: keyof Formulario) => ({
        'aria-invalid': Boolean(errores[nombre]),
        'aria-describedby': errores[nombre] ? `${nombre}-error` : undefined,
    });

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
                            Crear contraseña nueva
                        </h1>
                    </div>

                    {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                    <form onSubmit={alEnviar} noValidate>
                        <div className="mb-3">
                            <label htmlFor="email" className="form-label">
                                Correo
                            </label>
                            <input
                                type="email"
                                className={`form-control ${errores.email ? 'is-invalid' : ''}`}
                                id="email"
                                name="email"
                                autoComplete="username"
                                value={datos.email}
                                onChange={(e) => setDatos({ ...datos, email: e.target.value })}
                                {...atributosDeError('email')}
                                required
                            />
                            {error('email')}
                        </div>

                        <div className="mb-3">
                            <label htmlFor="password" className="form-label">
                                Nueva contraseña
                            </label>
                            <input
                                type="password"
                                className={`form-control ${errores.password ? 'is-invalid' : ''}`}
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                value={datos.password}
                                onChange={(e) => setDatos({ ...datos, password: e.target.value })}
                                {...atributosDeError('password')}
                                required
                                autoFocus
                            />
                            {error('password')}
                            <div className="form-text">Mínimo 8 caracteres.</div>
                        </div>

                        <div className="mb-3">
                            <label htmlFor="password_confirmation" className="form-label">
                                Repetir la nueva
                            </label>
                            <input
                                type="password"
                                className={`form-control ${errores.password_confirmation ? 'is-invalid' : ''}`}
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                value={datos.password_confirmation}
                                onChange={(e) => setDatos({ ...datos, password_confirmation: e.target.value })}
                                {...atributosDeError('password_confirmation')}
                                required
                            />
                            {error('password_confirmation')}
                        </div>

                        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={enviando || !token}>
                            {enviando && <span className="spinner-border spinner-border-sm me-2" aria-hidden />}
                            Guardar contraseña
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
