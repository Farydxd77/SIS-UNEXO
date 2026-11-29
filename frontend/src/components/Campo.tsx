import { useId, type InputHTMLAttributes } from 'react';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
    etiqueta: string;
    error?: string;
    ayuda?: string;
}

/**
 * Campo de formulario como en las vistas Blade: form-label, form-control,
 * is-invalid e invalid-feedback. Accesible (aria-invalid + aria-describedby).
 */
export function Campo({ etiqueta, error, ayuda, id, className = 'mb-3', ...resto }: Props) {
    const generado = useId();
    const idCampo = id ?? generado;
    const idMensaje = `${idCampo}-mensaje`;
    const esCasilla = resto.type === 'checkbox';

    if (esCasilla) {
        return (
            <div className={`form-check ${className}`}>
                <input {...resto} id={idCampo} className={`form-check-input ${error ? 'is-invalid' : ''}`} aria-invalid={Boolean(error)} aria-describedby={error ? idMensaje : undefined} />
                <label htmlFor={idCampo} className="form-check-label">
                    {etiqueta}
                </label>
                {error && (
                    <div id={idMensaje} className="invalid-feedback">
                        {error}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className={className}>
            <label htmlFor={idCampo} className="form-label">
                {etiqueta}
                {resto.required && <span className="text-danger"> *</span>}
            </label>
            <input
                {...resto}
                id={idCampo}
                aria-invalid={Boolean(error)}
                aria-describedby={error || ayuda ? idMensaje : undefined}
                className={`form-control ${error ? 'is-invalid' : ''}`}
            />
            {error ? (
                <div id={idMensaje} className="invalid-feedback">
                    {error}
                </div>
            ) : (
                ayuda && (
                    <div id={idMensaje} className="form-text">
                        {ayuda}
                    </div>
                )
            )}
        </div>
    );
}
