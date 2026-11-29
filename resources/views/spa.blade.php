<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ config('app.name', 'UNEXO') }}</title>

    {{-- Rutas base para React: funcionan igual en la raiz o en un subdirectorio (tecnoweb). --}}
    <script>
        window.__UNEXO__ = {{ Illuminate\Support\Js::from([
            'nombreApp' => config('app.name', 'UNEXO'),
            'rutaBase' => parse_url(route('spa'), PHP_URL_PATH) ?: '/',
            'urlApi' => url('/api/v1'),
        ]) }};
    </script>

    {{-- Aplica el tema guardado antes de pintar, para que no "parpadee" el tema por defecto. --}}
    <script>
        (function () {
            try {
                var p = JSON.parse(localStorage.getItem('unexo.preferencias') || '{}');
                var h = new Date().getHours();
                var modo = p.modo === 'auto' || !p.modo ? (h >= 7 && h < 19 ? 'claro' : 'oscuro') : p.modo;
                var r = document.documentElement;
                r.dataset.tema = p.tema || 'adultos';
                r.dataset.modo = modo;
                r.dataset.contraste = p.altoContraste ? 'alto' : 'normal';
                r.style.fontSize = (p.escalaFuente || 100) + '%';
            } catch (e) {}
        })();
    </script>

    @fonts

    @viteReactRefresh
    @vite('frontend/src/main.tsx')
</head>
<body>
    <div id="app"></div>
    <noscript>Necesitas activar JavaScript para usar {{ config('app.name', 'UNEXO') }}.</noscript>
</body>
</html>
