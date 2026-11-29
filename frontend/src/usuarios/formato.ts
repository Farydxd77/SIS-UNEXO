/** Como ucfirst() de PHP: "docente" -> "Docente". */
export function mayusculaInicial(texto: string): string {
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Iniciales del avatar: primera letra del nombre y de los apellidos. */
export function iniciales(nombre: string, apellidos: string | null): string {
    return `${nombre.charAt(0)}${(apellidos ?? '').charAt(0)}`.toUpperCase();
}

/** Fecha y hora ISO de la API como "d/m/Y H:i" (formato de la vista original). */
export function fechaHora(valor: string | null): string {
    if (!valor) {
        return '--';
    }
    const fecha = new Date(valor);
    const dos = (n: number) => String(n).padStart(2, '0');

    return `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`;
}
