import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alerta, Boton, Campo } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { cuentaApi, erroresPasswordNueva } from '@/cuenta/api';
import { MarcoPublico } from '@/cuenta/components/MarcoPublico';

interface Formulario extends Record<string, string> {
    email: string;
    password: string;
    password_confirmation: string;
}

/**
 * Contraseña nueva desde el enlace del correo (publica).
 * Ruta sugerida: /password/restablecer/:token?email=...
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

    return (
        <MarcoPublico titulo="Crea una contraseña nueva">
            <form onSubmit={alEnviar} noValidate className="space-y-5">
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <Campo
                    etiqueta="Correo"
                    type="email"
                    autoComplete="username"
                    required
                    value={datos.email}
                    error={errores.email}
                    onChange={(e) => setDatos({ ...datos, email: e.target.value })}
                />
                <Campo
                    etiqueta="Nueva contraseña"
                    type="password"
                    autoComplete="new-password"
                    required
                    ayuda="Mínimo 8 caracteres."
                    value={datos.password}
                    error={errores.password}
                    onChange={(e) => setDatos({ ...datos, password: e.target.value })}
                />
                <Campo
                    etiqueta="Repite la nueva contraseña"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={datos.password_confirmation}
                    error={errores.password_confirmation}
                    onChange={(e) => setDatos({ ...datos, password_confirmation: e.target.value })}
                />

                <Boton type="submit" cargando={enviando} disabled={!token} className="w-full">
                    Guardar contraseña
                </Boton>

                <p className="flex flex-wrap justify-between gap-2 text-sm">
                    <Link to="/password/olvidada" className="font-semibold text-primario hover:underline">
                        Pedir otro enlace
                    </Link>
                    <Link to="/login" className="font-semibold text-primario hover:underline">
                        Iniciar sesión
                    </Link>
                </p>
            </form>
        </MarcoPublico>
    );
}
