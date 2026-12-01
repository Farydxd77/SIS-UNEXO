import axios from 'axios';
import { borrarToken, leerToken } from '@/lib/almacenamiento';
import { config } from '@/lib/config';
import { invalidarConsultas } from '@/shared/consultas/clienteConsultas';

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

/** Escrituras que no cambian datos que se muestran en las listas (contador de visitas, login/logout). */
const NO_INVALIDAN = ['/visitas', '/auth/login', '/auth/logout'];

/** Evento que escucha AuthContext para cerrar la sesion si el token deja de valer. */
export const EVENTO_SESION_EXPIRADA = 'unexo:sesion-expirada';

api.interceptors.request.use((peticion) => {
    const token = leerToken();

    if (token) {
        peticion.headers.Authorization = `Bearer ${token}`;
    }

    return peticion;
});

api.interceptors.response.use(
    (respuesta) => {
        // Algo se creo, edito o borro: los datos guardados pueden estar viejos.
        const metodo = respuesta.config.method?.toLowerCase() ?? 'get';
        if (metodo !== 'get' && !NO_INVALIDAN.includes(respuesta.config.url ?? '')) {
            invalidarConsultas();
        }

        return respuesta;
    },
    (error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            borrarToken();
            window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
        }

        return Promise.reject(error);
    },
);
