const moneda = new Intl.NumberFormat('es-BO', { style: 'currency', currency: 'BOB' });
const fecha = new Intl.DateTimeFormat('es-BO', { day: '2-digit', month: 'short', year: 'numeric' });

export function formatearMoneda(monto: number): string {
    return moneda.format(monto);
}

/** Recibe "AAAA-MM-DD" (fecha sin hora de la API) sin desfasarla por zona horaria. */
export function formatearFecha(valor: string | null): string {
    if (!valor) {
        return '—';
    }

    const [anio, mes, dia] = valor.split('-').map(Number);
    return fecha.format(new Date(anio, mes - 1, dia));
}
