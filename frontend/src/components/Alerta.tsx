import { useState, type ReactNode } from 'react';

type Tipo = 'exito' | 'peligro' | 'aviso' | 'info' | 'secundario';

const clases: Record<Tipo, string> = {
    exito: 'alert-success',
    peligro: 'alert-danger',
    aviso: 'alert-warning',
    info: 'alert-info',
    secundario: 'alert-secondary',
};

/** Mensaje de Bootstrap (alert), como layouts/mensajes.blade.php. */
export function Alerta({ tipo = 'info', cerrable = false, className = '', children }: { tipo?: Tipo; cerrable?: boolean; className?: string; children: ReactNode }) {
    const [visible, setVisible] = useState(true);

    if (!visible) {
        return null;
    }

    return (
        <div role={tipo === 'peligro' ? 'alert' : 'status'} className={`alert ${clases[tipo]} ${cerrable ? 'alert-dismissible' : ''} ${className}`}>
            {children}
            {cerrable && <button type="button" className="btn-close" aria-label="Cerrar" onClick={() => setVisible(false)} />}
        </div>
    );
}
