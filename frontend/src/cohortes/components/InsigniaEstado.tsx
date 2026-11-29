/** Estado de una cohorte o un grupo: <span class="badge text-bg-{color}">, como en las vistas Blade. */
export function InsigniaEstado({ color, etiqueta }: { color: string; etiqueta: string }) {
    return <span className={`badge text-bg-${color}`}>{etiqueta}</span>;
}
