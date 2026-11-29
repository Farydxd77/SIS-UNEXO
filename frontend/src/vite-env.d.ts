/// <reference types="vite/client" />

interface ConfiguracionUnexo {
    nombreApp: string;
    rutaBase: string;
    urlApi: string;
}

interface Window {
    __UNEXO__?: ConfiguracionUnexo;
}
