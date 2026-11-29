<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>{{ config('app.name', 'UNEXO') }}</title>

    {{-- Mismo diseno de siempre: Bootstrap 5 + iconos + tipografias + unexo.css --}}
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" integrity="sha384-sRIl4kxILFvY47J16cr9ZwB07vP4J8+LH7qKQnuqkuIAvNWLzeN8tE5YBujZqJLB" crossorigin="anonymous">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Nunito:wght@400;600;800&display=swap" rel="stylesheet">
    <link href="{{ asset('css/unexo.css') }}?v=19" rel="stylesheet">

    {{-- Rutas base para React: funcionan igual en la raiz o en un subdirectorio (tecnoweb). --}}
    <script>
        window.__UNEXO__ = {{ Illuminate\Support\Js::from([
            'nombreApp' => config('app.name', 'UNEXO'),
            'rutaBase' => parse_url(route('spa'), PHP_URL_PATH) ?: '/',
            'urlApi' => url('/api/v1'),
        ]) }};
    </script>

    {{-- Aplica tema y accesibilidad guardados antes de pintar, para que no "parpadee". --}}
    <script>
        (function () {
            try {
                var p = JSON.parse(localStorage.getItem('unexo.preferencias.v2') || '{}');
                var h = new Date().getHours();
                var modo = p.modo === 'auto' ? (h >= 7 && h < 19 ? 'claro' : 'oscuro') : (p.modo || 'claro');
                var r = document.documentElement;
                r.dataset.tema = p.tema || 'adultos';
                r.dataset.modo = modo;
                r.dataset.bsTheme = modo === 'oscuro' ? 'dark' : 'light';
                r.dataset.contraste = p.altoContraste ? 'alto' : 'normal';
                r.style.fontSize = (p.escalaFuente || 100) + '%';
            } catch (e) {}
        })();
    </script>

    @viteReactRefresh
    @vite('frontend/src/main.tsx')
</head>
<body>
    <div id="app"></div>
    <noscript>Necesitas activar JavaScript para usar {{ config('app.name', 'UNEXO') }}.</noscript>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js" crossorigin="anonymous"></script>
</body>
</html>
