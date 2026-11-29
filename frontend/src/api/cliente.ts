import axios from 'axios';
import { borrar, CLAVES, leer } from '@/lib/almacenamiento';
import { config } from '@/lib/config';

/**
 * Cliente HTTP unico hacia la capa de negocio (Laravel API REST).
 * Todas las peticiones del frontend pasan por aqui.
 */
export const api = axios.create({
    baseURL: config.urlApi,
    headers: {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    },
});

/** Evento que escucha AuthContext para cerrar la sesion si el token deja de valer. */
export const EVENTO_SESION_EXPIRADA = 'unexo:sesion-expirada';

api.interceptors.request.use((peticion) => {
    const token = leer<string | null>(CLAVES.token, null);

    if (token) {
        peticion.headers.Authorization = `Bearer ${token}`;
    }

    return peticion;
});

api.interceptors.response.use(
    (respuesta) => respuesta,
    (error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            borrar(CLAVES.token);
            window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
        }

        return Promise.reject(error);
    },
);
