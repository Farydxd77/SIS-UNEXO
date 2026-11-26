<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('titulo', 'Inicio') - UNEXO</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/css/bootstrap.min.css" rel="stylesheet" integrity="sha384-sRIl4kxILFvY47J16cr9ZwB07vP4J8+LH7qKQnuqkuIAvNWLzeN8tE5YBujZqJLB" crossorigin="anonymous">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css" rel="stylesheet">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link href="{{ asset('css/unexo.css') }}?v=18" rel="stylesheet">
</head>
<body>

@auth
    @php
        $usuario = auth()->user();
        $esAdmin = $usuario->esAdministrador();
        $ruta = (string) request()->route()?->getName();
        $raiz = explode('.', $ruta)[0];
        $iniciales = mb_strtoupper(mb_substr($usuario->name, 0, 1).mb_substr($usuario->apellidos ?? '', 0, 1));

        // Administracion del sitio: cada area con sus paginas.
        $areasAdmin = [
            'general' => ['Panel general', 'dashboard', ['dashboard'], 'bi-speedometer2'],
            'usuarios' => ['Usuarios', 'usuarios.index', ['usuarios', 'roles'], 'bi-people'],
            'catalogo' => ['Catálogo', 'programas.index', ['programas', 'modulos'], 'bi-journal-bookmark'],
            'planificacion' => ['Planificación', 'cohortes.index', ['cohortes', 'grupos'], 'bi-calendar3'],
            'matriculas' => ['Matrículas', 'matriculas.index', ['matriculas'], 'bi-person-check'],
        ];
        $subpaginas = [
            'usuarios' => [['Usuarios', route('usuarios.index'), 'usuarios.*'], ['Roles', route('roles.index'), 'roles.*']],
            'catalogo' => [['Programas', route('programas.index'), 'programas.*'], ['Módulos', route('modulos.index'), 'modulos.*']],
            'planificacion' => [
                ['Cohortes', route('cohortes.index'), 'cohortes.*', fn () => request('vista') !== 'historial'],
                ['Historial de cohortes', route('cohortes.index', ['vista' => 'historial']), 'cohortes.index', fn () => request('vista') === 'historial'],
                ['Grupos', route('grupos.index'), 'grupos.*'],
            ],
            'matriculas' => [['Matrículas', route('matriculas.index'), 'matriculas.index'], ['Inscribir alumno', route('matriculas.create'), 'matriculas.create']],
        ];

        $areaActual = null;
        if ($esAdmin) {
            foreach ($areasAdmin as $clave => [, , $raices]) {
                if (in_array($raiz, $raices, true)) {
                    $areaActual = $clave;
                }
            }
        }

        $enAreaPersonal = request()->routeIs('area-personal') || (request()->routeIs('dashboard') && ! $esAdmin);
        $menuPrincipal = [
            ['Área personal', route('area-personal'), $enAreaPersonal, 'bi-person-workspace'],
            ['Mis cursos', route('mis-cursos.index'), request()->routeIs('mis-cursos.*'), 'bi-journal-text'],
            ['Oferta académica', route('oferta.index'), request()->routeIs('oferta.*'), 'bi-mortarboard'],
            ['Página principal', route('inicio'), request()->routeIs('inicio'), 'bi-house'],
        ];

        // Migas de pan armadas a partir del nombre de la ruta.
        $secciones = [
            'usuarios' => ['Usuarios', 'Usuarios'],
            'roles' => ['Usuarios', 'Roles'],
            'programas' => ['Catálogo', 'Programas'],
            'modulos' => ['Catálogo', 'Módulos'],
            'cohortes' => ['Planificación', 'Cohortes'],
            'grupos' => ['Planificación', 'Grupos'],
            'matriculas' => ['Matrículas', null],
            'oferta' => ['Oferta académica', null],
            'mis-cursos' => ['Mis cursos', null],
            'perfil' => ['Perfil', null],
            'password' => ['Cambiar contraseña', null],
        ];
        $acciones = ['create' => 'Nuevo', 'edit' => 'Editar', 'show' => 'Detalle', 'estructura' => 'Módulos del programa', 'notas' => 'Notas', 'asignar' => 'Asignar docentes y Meet'];

        if (! $esAdmin) {
            $secciones['grupos'] = ['Mis cursos', null];
        }

        $partes = explode('.', $ruta);
        $migas = [];

        if (isset($secciones[$partes[0]])) {
            [$categoria, $pagina] = $secciones[$partes[0]];
            $accion = $acciones[$partes[1] ?? ''] ?? null;
            $indice = Route::has($partes[0].'.index') && ($partes[0] === 'oferta' || $esAdmin)
                ? route($partes[0].'.index')
                : null;
            if (! $esAdmin && $partes[0] === 'grupos') {
                $indice = route('mis-cursos.index');
            }

            if ($pagina) {
                $migas[] = [$categoria, null];
                $migas[] = [$pagina, $accion ? $indice : null];
            } else {
                $migas[] = [$categoria, $accion ? $indice : null];
            }

            if ($accion) {
                $migas[] = [$accion, null];
            }
        }

        $inicioMigas = $areaActual
            ? ['Administración', route('dashboard')]
            : ['Área personal', route('area-personal')];
    @endphp

    <aside class="lateral offcanvas-lg offcanvas-start" id="lateral" tabindex="-1" aria-label="Menú principal">
        <div class="d-flex align-items-start justify-content-between">
            <a href="{{ route('inicio') }}" class="marca"><x-logo :alto="46" tono="claro" /></a>
            <button type="button" class="btn-close d-lg-none m-3" data-bs-dismiss="offcanvas" data-bs-target="#lateral" aria-label="Cerrar menú"></button>
        </div>

        <nav class="grupo" aria-label="Mi espacio">
            <div class="grupo-titulo">Mi espacio</div>
            @foreach ($menuPrincipal as [$texto, $destino, $activo, $icono])
                <a href="{{ $destino }}" class="item {{ $activo ? 'active' : '' }}"><i class="bi {{ $icono }}"></i>{{ $texto }}</a>
            @endforeach
        </nav>

        @if ($misCursos->isNotEmpty())
            <nav class="grupo" aria-label="Cursos en marcha">
                <div class="grupo-titulo">Cursos en marcha</div>
                @foreach ($misCursos as $curso)
                    <a href="{{ route('grupos.show', $curso) }}"
                       class="item {{ request()->routeIs('grupos.*') && request()->route('grupo')?->id === $curso->id ? 'active' : '' }}">
                        <i class="bi bi-play-btn"></i><span class="curso">{{ $curso->nombre_completo }}</span>
                    </a>
                @endforeach
            </nav>
        @endif

        {{-- Los enlaces de admin solo se pintan para el admin. El
             middleware 'rol' vuelve a comprobarlo en el servidor. --}}
        @if ($esAdmin)
            <nav class="grupo" aria-label="Administración">
                <div class="grupo-titulo">Administración</div>
                @foreach ($areasAdmin as $clave => [$etiqueta, $destino, , $icono])
                    <a href="{{ route($destino) }}" class="item {{ $areaActual === $clave ? 'active' : '' }}"><i class="bi {{ $icono }}"></i>{{ $etiqueta }}</a>
                    @if ($areaActual === $clave && isset($subpaginas[$clave]))
                        @foreach ($subpaginas[$clave] as $sub)
                            @php($activa = request()->routeIs($sub[2]) && (! isset($sub[3]) || $sub[3]()))
                            <a href="{{ $sub[1] }}" class="sub {{ $activa ? 'active' : '' }}">{{ $sub[0] }}</a>
                        @endforeach
                    @endif
                @endforeach
            </nav>
        @endif
    </aside>

    <div class="principal">
        <header class="superior">
            <div class="d-flex align-items-center gap-3 min-w-0">
                <button class="btn-menu d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#lateral" aria-label="Abrir menú">
                    <i class="bi bi-list"></i>
                </button>
                <nav class="migas" aria-label="Ruta">
                    <a href="{{ $inicioMigas[1] }}">{{ $inicioMigas[0] }}</a>
                    @foreach ($migas as [$texto, $enlace])
                        <span class="sep">/</span>
                        @if ($enlace && ! $loop->last)
                            <a href="{{ $enlace }}">{{ $texto }}</a>
                        @else
                            <span class="{{ $loop->last ? 'actual' : '' }}">{{ $texto }}</span>
                        @endif
                    @endforeach
                </nav>
            </div>

            <div class="usuario">
                <a href="{{ route('perfil.show') }}" class="d-flex align-items-center gap-2 text-reset text-decoration-none" title="Mi perfil">
                    <span class="iniciales">{{ $iniciales }}</span>
                    <span class="nombre d-none d-md-block">
                        {{ $usuario->nombre_completo }}
                        <small>{{ $usuario->roles->map(fn ($r) => ucfirst($r->nombre))->join(', ') ?: 'sin rol' }}</small>
                    </span>
                </a>
                {{-- Cerrar sesion cambia estado: va por POST, no por enlace. --}}
                <form action="{{ route('logout') }}" method="POST" class="m-0">
                    @csrf
                    <button type="submit" class="btn btn-salir"><i class="bi bi-box-arrow-right me-1"></i>Salir</button>
                </form>
            </div>
        </header>

        <main class="contenido">
            @if ($areaActual && isset($subpaginas[$areaActual]))
                <nav class="pestanas" aria-label="Páginas del área">
                    @foreach ($subpaginas[$areaActual] as $sub)
                        @php($activa = request()->routeIs($sub[2]) && (! isset($sub[3]) || $sub[3]()))
                        <a href="{{ $sub[1] }}" class="{{ $activa ? 'active' : '' }}">{{ $sub[0] }}</a>
                    @endforeach
                </nav>
            @endif

            @include('layouts.mensajes')

            @yield('content')
        </main>

        <footer class="pie">
            <span><strong>UNEXO</strong> &middot; Unidad de Emprendimiento y Tecnología Avanzada</span>
            <span>Formación continua &middot; {{ now()->year }}</span>
        </footer>
    </div>
@else
    <div class="franja-marca"></div>
    @unless (request()->routeIs('login'))
        <header class="superior-publica">
            <a href="{{ route('inicio') }}" class="marca"><x-logo :alto="44" /></a>
            <a href="{{ route('login') }}" class="btn btn-primary"><i class="bi bi-box-arrow-in-right me-1"></i>Iniciar sesión</a>
        </header>
    @endunless

    <main class="contenido mx-auto">
        @include('layouts.mensajes')

        @yield('content')
    </main>

    <footer class="pie">
        <span><strong>UNEXO</strong> &middot; Unidad de Emprendimiento y Tecnología Avanzada</span>
        <span>Formación continua &middot; {{ now()->year }}</span>
    </footer>
@endauth

<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.8/dist/js/bootstrap.bundle.min.js" crossorigin="anonymous"></script>
@stack('scripts')
</body>
</html>
