import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import type { ItemMenu, SubpaginaMenu } from '@/api/tipos';
import { useAuth } from '@/auth/hooks/useAuth';

export interface Miga {
    texto: string;
    ruta: string | null;
}

/** Nombre de la accion segun el ultimo tramo de la URL (como en el layout Blade). */
const ACCIONES: Record<string, string> = {
    nuevo: 'Nuevo',
    nueva: 'Nuevo',
    editar: 'Editar',
    notas: 'Notas',
    asignar: 'Asignar docentes y Meet',
    estructura: 'Módulos del programa',
    password: 'Cambiar contraseña',
};

function rutaSinConsulta(ruta: string): string {
    return ruta.split('?')[0];
}

/** ¿La URL actual pertenece a esta ruta del menu? ("/usuarios" incluye "/usuarios/5/editar"). */
function pertenece(pathname: string, ruta: string): boolean {
    const base = rutaSinConsulta(ruta);

    return base === '/' ? pathname === '/' : pathname === base || pathname.startsWith(`${base}/`);
}

/** Subpagina activa: la que coincide con la URL y la consulta (p. ej. ?vista=historial). */
function subpaginaActiva(hijos: SubpaginaMenu[], pathname: string, search: string): SubpaginaMenu | undefined {
    const conConsulta = hijos.find((h) => h.ruta.includes('?') && `${pathname}${search}`.startsWith(h.ruta));
    if (conConsulta) {
        return conConsulta;
    }

    return [...hijos]
        .filter((h) => !h.ruta.includes('?') && pertenece(pathname, h.ruta))
        .sort((a, b) => b.ruta.length - a.ruta.length)[0];
}

/**
 * Estado del menu para la URL actual: area de administracion activa,
 * subpagina activa (pestanas) y migas de pan.
 */
export function useNavegacion() {
    const { menu } = useAuth();
    const { pathname, search } = useLocation();

    return useMemo(() => {
        const areas = menu.filter((item) => item.seccion === 'administracion');

        const areaActual: ItemMenu | undefined = areas.find(
            (area) => pertenece(pathname, area.ruta) || area.hijos.some((h) => pertenece(pathname, h.ruta)),
        );
        const subActual = areaActual ? subpaginaActiva(areaActual.hijos, pathname, search) : undefined;
        const itemPrincipal = areaActual ? undefined : menu.find((item) => item.seccion === 'principal' && item.ruta !== '/' && pertenece(pathname, item.ruta));

        const migas: Miga[] = [];
        const tramos = pathname.split('/').filter(Boolean);
        const ultimo = tramos.at(-1) ?? '';
        const accion = ACCIONES[ultimo] ?? (/^\d+$/.test(ultimo) ? 'Detalle' : null);

        if (areaActual) {
            migas.push({ texto: areaActual.texto, ruta: null });
            if (subActual && subActual.texto !== areaActual.texto) {
                migas.push({ texto: subActual.texto, ruta: accion ? subActual.ruta : null });
            }
        } else if (itemPrincipal && itemPrincipal.ruta !== '/area-personal') {
            migas.push({ texto: itemPrincipal.texto, ruta: accion ? itemPrincipal.ruta : null });
        } else if (tramos[0] === 'grupos') {
            migas.push({ texto: 'Mis cursos', ruta: '/mis-cursos' });
        } else if (tramos[0] === 'perfil') {
            migas.push({ texto: 'Perfil', ruta: accion ? '/perfil' : null });
        }

        if (accion && migas.length > 0) {
            migas.push({ texto: accion, ruta: null });
        }

        const inicio: Miga = areaActual ? { texto: 'Administración', ruta: '/dashboard' } : { texto: 'Área personal', ruta: '/area-personal' };

        return { areaActual, subActual, migas, inicio };
    }, [menu, pathname, search]);
}
