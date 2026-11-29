import { useId, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    etiqueta: string;
    error?: string;
    ayuda?: string;
}

/**
 * Campo de formulario accesible: etiqueta asociada, error anunciado
 * por lectores de pantalla (aria-invalid + aria-describedby).
 */
export function Campo({ etiqueta, error, ayuda, id, className = '', ...resto }: Props) {
    const generado = useId();
    const idCampo = id ?? generado;
    const idMensaje = `${idCampo}-mensaje`;

    return (
        <div className={`flex flex-col gap-1 ${className}`}>
            <label htmlFor={idCampo} className="text-sm font-semibold text-texto">
                {etiqueta}
                {resto.required && <span className="text-peligro"> *</span>}
            </label>
            <input
                {...resto}
                id={idCampo}
                aria-invalid={Boolean(error)}
                aria-describedby={error || ayuda ? idMensaje : undefined}
                className={`rounded-tema border bg-superficie px-3 py-2 text-texto placeholder:text-texto-suave ${
                    error ? 'border-peligro' : 'border-borde'
                }`}
            />
            {(error || ayuda) && (
                <p id={idMensaje} role={error ? 'alert' : undefined} className={`text-sm ${error ? 'text-peligro' : 'text-texto-suave'}`}>
                    {error ?? ayuda}
                </p>
            )}
        </div>
    );
}
