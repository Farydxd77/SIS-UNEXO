import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Alerta, Boton, Campo } from '@/components';
import { erroresDeCampo, mensajeDeError } from '@/lib/errores';
import { hayErrores, reglas, validar, type Errores } from '@/lib/validacion';
import { cuentaApi } from '@/cuenta/api';
import { MarcoPublico } from '@/cuenta/components/MarcoPublico';

interface Formulario extends Record<string, string> {
    email: string;
}

/** "¿Olvidaste tu contraseña?": pide el enlace de restablecimiento por correo (publica). */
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
        <MarcoPublico titulo="¿Olvidaste tu contraseña?">
            <form onSubmit={alEnviar} noValidate className="space-y-5">
                <p className="text-sm text-texto-suave">Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.</p>

                {exito && <Alerta tipo="exito">{exito}</Alerta>}
                {errorGeneral && <Alerta tipo="peligro">{errorGeneral}</Alerta>}

                <Campo
                    etiqueta="Correo"
                    type="email"
                    autoComplete="email"
                    required
                    value={datos.email}
                    error={errores.email}
                    onChange={(e) => setDatos({ email: e.target.value })}
                />

                <Boton type="submit" cargando={enviando} className="w-full">
                    Enviar enlace
                </Boton>

                <p className="text-center text-sm">
                    <Link to="/login" className="font-semibold text-primario hover:underline">
                        Volver a iniciar sesión
                    </Link>
                </p>
            </form>
        </MarcoPublico>
    );
}
