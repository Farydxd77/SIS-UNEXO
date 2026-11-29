import { useId, type TextareaHTMLAttributes } from 'react';

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    etiqueta: string;
    error?: string;
}

/** Texto largo (descripcion, temario) con la misma apariencia que Campo. */
export function AreaTexto({ etiqueta, error, id, className = '', ...resto }: Props) {
    const generado = useId();
    const idCampo = id ?? generado;

    return (
        <div className={`flex flex-col gap-1 ${className}`}>
            <label htmlFor={idCampo} className="text-sm font-semibold text-texto">
                {etiqueta}
            </label>
            <textarea
                rows={3}
                {...resto}
                id={idCampo}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${idCampo}-error` : undefined}
                className={`rounded-tema border bg-superficie px-3 py-2 text-texto placeholder:text-texto-suave ${error ? 'border-peligro' : 'border-borde'}`}
            />
            {error && (
                <p id={`${idCampo}-error`} role="alert" className="text-sm text-peligro">
                    {error}
                </p>
            )}
        </div>
    );
}
