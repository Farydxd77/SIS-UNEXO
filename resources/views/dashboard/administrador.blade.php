@extends('layouts.app')

@section('titulo', 'Panel del administrador')

@section('content')

    <div class="encabezado-pagina">
        <div>
            <div class="antetitulo">Administración del sitio</div>
            <h1 class="mb-1">Panel del administrador</h1>
            <p class="text-secondary mb-0">Hola, {{ auth()->user()->name }}. Este es el estado de UNEXO hoy, {{ now()->locale('es')->isoFormat('D [de] MMMM [de] YYYY') }}.</p>
        </div>
        <div class="d-flex flex-wrap gap-2">
            <a href="{{ route('matriculas.create') }}" class="btn btn-primary"><i class="bi bi-person-plus me-1"></i>Inscribir alumno</a>
            <a href="{{ route('cohortes.create') }}" class="btn btn-outline-secondary"><i class="bi bi-calendar-plus me-1"></i>Nueva cohorte</a>
        </div>
    </div>

    {{-- Guia: el camino completo, en orden, y lo que quedo a medio hacer. --}}
    <div class="row g-3 mb-4">
        <div class="col-xl-7">
            <div class="acceso-area">
                <h2 class="h5 mb-1">¿Cómo lanzo un programa?</h2>
                <p class="text-secondary small mb-3">Sigue estos pasos en orden. Cada uno te lleva a la pantalla correcta.</p>
                <ol class="list-group list-group-flush">
                    @foreach ([
                        ['Crea el programa con sus módulos', 'Todo en una sola pantalla: datos, módulos nuevos y existentes.', 'Nuevo programa', route('programas.create')],
                        ['Abre el programa', 'Cuando tiene todos sus módulos, pásalo de borrador a abierto.', 'Ver programas', route('programas.index')],
                        ['Crea una cohorte', 'Es la edición con fechas. Genera sola un grupo por cada módulo.', 'Nueva cohorte', route('cohortes.create')],
                        ['Asigna docentes, horarios y Meet', 'Se completa todo en una sola pantalla, desde la cohorte.', 'Ver cohortes', route('cohortes.index')],
                        ['Inscribe a los alumnos', 'Busca a la persona por su documento y elige la cohorte o el módulo.', 'Inscribir alumno', route('matriculas.create')],
                    ] as [$titulo, $ayuda, $boton, $destino])
                        <li class="list-group-item d-flex align-items-center gap-3 px-0">
                            <span class="badge text-bg-dark">{{ $loop->iteration }}</span>
                            <div class="flex-grow-1">
                                <div class="fw-semibold">{{ $titulo }}</div>
                                <div class="small text-secondary">{{ $ayuda }}</div>
                            </div>
                            <a href="{{ $destino }}" class="btn btn-sm btn-outline-primary text-nowrap">{{ $boton }}</a>
                        </li>
                    @endforeach
                </ol>
            </div>
        </div>

        <div class="col-xl-5">
            <div class="acceso-area">
                <h2 class="h5 mb-1">Pendientes</h2>
                <p class="text-secondary small mb-3">Lo que quedó a medio hacer y el paso que sigue.</p>
                <ul class="list-group list-group-flush">
                    @foreach ($programasEnBorrador as $programa)
                        @php
                            $faltan = max(0, $programa->cantidad_modulos - $programa->modulos_count);
                        @endphp
                        <li class="list-group-item d-flex align-items-center gap-2 px-0">
                            <div class="flex-grow-1 small">
                                <div class="fw-semibold">{{ $programa->nombre }}</div>
                                <div class="text-secondary">
                                    {{ $faltan > 0 ? "Programa en borrador: le faltan {$faltan} módulo(s)." : 'Programa en borrador: ya está listo para abrir.' }}
                                </div>
                            </div>
                            @if ($faltan > 0)
                                <a href="{{ route('programas.edit', $programa) }}" class="btn btn-sm btn-outline-primary text-nowrap">Agregar módulos</a>
                            @else
                                <a href="{{ route('programas.show', $programa) }}" class="btn btn-sm btn-outline-primary text-nowrap">Abrirlo</a>
                            @endif
                        </li>
                    @endforeach

                    @foreach ($programasSinCohorte as $programa)
                        <li class="list-group-item d-flex align-items-center gap-2 px-0">
                            <div class="flex-grow-1 small">
                                <div class="fw-semibold">{{ $programa->nombre }}</div>
                                <div class="text-secondary">Programa abierto, pero sin ninguna cohorte.</div>
                            </div>
                            <a href="{{ route('cohortes.create', ['programa' => $programa->id]) }}" class="btn btn-sm btn-outline-primary text-nowrap">Crear cohorte</a>
                        </li>
                    @endforeach

                    @foreach ($cohortesPorCompletar as $cohorte)
                        <li class="list-group-item d-flex align-items-center gap-2 px-0">
                            <div class="flex-grow-1 small">
                                <div class="fw-semibold">{{ $cohorte->nombre }}</div>
                                <div class="text-secondary">{{ $cohorte->grupos_por_completar_count }} grupo(s) sin docente u horario.</div>
                            </div>
                            <a href="{{ route('cohortes.asignar', $cohorte) }}" class="btn btn-sm btn-outline-primary text-nowrap">Completar</a>
                        </li>
                    @endforeach

                    @if ($programasEnBorrador->isEmpty() && $programasSinCohorte->isEmpty() && $cohortesPorCompletar->isEmpty())
                        <li class="list-group-item px-0 text-secondary small">
                            <i class="bi bi-check-circle text-success me-1"></i>Todo al día: no hay nada a medio hacer.
                        </li>
                    @endif
                </ul>
            </div>
        </div>
    </div>

    {{-- Cifras del sitio. --}}
    <div class="row g-3 mb-4">
        @foreach ([
            ['bi-people', $totalUsuarios, 'Usuarios activos', "{$totalDocentes} docentes · {$totalEstudiantes} estudiantes", route('usuarios.index')],
            ['bi-journal-bookmark', $totalProgramas, 'Programas', "{$programasAbiertos} abiertos", route('programas.index')],
            ['bi-book', $totalModulos, 'Módulos', "{$modulosAbiertos} abiertos", route('modulos.index')],
            ['bi-person-check', $matriculasVigentes, 'Matrículas vigentes', "en {$totalCohortes} cohorte(s)", route('matriculas.index')],
        ] as [$icono, $valor, $etiqueta, $detalle, $destino])
            <div class="col-6 col-xl-3">
                <a href="{{ $destino }}" class="tarjeta-cifra">
                    <div class="d-flex justify-content-between align-items-start">
                        <span class="etiqueta">{{ $etiqueta }}</span>
                        <i class="bi {{ $icono }}"></i>
                    </div>
                    <div class="numero">{{ number_format($valor) }}</div>
                    <div class="detalle">{{ $detalle }}</div>
                </a>
            </div>
        @endforeach
    </div>

    {{-- Accesos directos por area. --}}
    <div class="row g-3 mb-4">
        @foreach ([
            ['bi-people', 'Usuarios', 'Cuentas, datos personales y roles del sistema.', [
                ['Ver lista de usuarios', route('usuarios.index')],
                ['Agregar un usuario', route('usuarios.create')],
                ['Definir roles', route('roles.index')],
            ]],
            ['bi-journal-bookmark', 'Catálogo', 'Programas y los módulos que los componen.', [
                ['Gestionar programas', route('programas.index')],
                ['Gestionar módulos', route('modulos.index')],
                ['Ver la oferta pública', route('oferta.index')],
            ]],
            ['bi-calendar3', 'Planificación', 'Ediciones de cada programa y sus grupos.', [
                ['Cohortes vigentes', route('cohortes.index')],
                ['Crear una cohorte', route('cohortes.create')],
                ['Historial de cohortes', route('cohortes.index', ['vista' => 'historial'])],
                ['Gestionar grupos', route('grupos.index')],
            ]],
            ['bi-person-check', 'Matrículas', 'Inscripciones manuales y las que llegan del CRM.', [
                ['Inscribir un alumno', route('matriculas.create')],
                ['Ver matrículas', route('matriculas.index')],
            ]],
        ] as [$icono, $categoria, $descripcion, $enlaces])
            <div class="col-md-6 col-xl-3">
                <div class="acceso-area">
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <i class="bi {{ $icono }}"></i>
                        <h2 class="h5 mb-0">{{ $categoria }}</h2>
                    </div>
                    <p class="text-secondary small mb-2">{{ $descripcion }}</p>
                    <ul class="list-unstyled mb-0">
                        @foreach ($enlaces as [$texto, $url])
                            <li><a href="{{ $url }}"><i class="bi bi-chevron-right me-1"></i>{{ $texto }}</a></li>
                        @endforeach
                    </ul>
                </div>
            </div>
        @endforeach
    </div>

    <div class="row g-3">
        <div class="col-xl-8">
            <h5 class="mb-3">Grupos en convocatoria</h5>
            <div class="table-responsive mb-4">
                <table class="table table-hover tabla-compacta align-middle">
                    <thead class="table-light">
                        <tr>
                            <th>Grupo</th>
                            <th>Docente</th>
                            <th>Fechas</th>
                            <th class="text-center">Cupo</th>
                            <th>Para habilitar</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse ($gruposEnConvocatoria as $grupo)
                            <tr>
                                <td><a href="{{ route('grupos.show', $grupo) }}">{{ $grupo->nombre_completo }}</a></td>
                                <td class="small">{{ $grupo->docente?->nombre_completo ?? '--' }}</td>
                                <td class="small text-nowrap">
                                    {{ $grupo->fecha_inicio->format('d/m/y') }} - {{ $grupo->fecha_fin->format('d/m/y') }}
                                </td>
                                <td class="text-center">
                                    <span class="badge text-bg-{{ $grupo->alcanzoCupoMinimo() ? 'success' : 'warning' }}">
                                        {{ $grupo->indicadorCupo() }}
                                    </span>
                                </td>
                                <td class="small">
                                    @if ($grupo->puedeSerHabilitado())
                                        <span class="text-success">Listo para habilitar</span>
                                    @else
                                        <span class="text-secondary">{{ implode('; ', $grupo->faltantesParaHabilitar()) }}</span>
                                    @endif
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="5" class="text-center text-secondary py-4">No hay grupos en convocatoria.</td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>

            <div class="d-flex justify-content-between align-items-baseline mb-3">
                <h5 class="mb-0">Cohortes vigentes</h5>
                <a href="{{ route('cohortes.index') }}" class="small">Ver todas</a>
            </div>
            <div class="table-responsive">
                <table class="table table-hover tabla-compacta align-middle">
                    <thead class="table-light">
                        <tr>
                            <th>Cohorte</th>
                            <th>Programa</th>
                            <th>Inicio</th>
                            <th class="text-center">Grupos</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse ($cohortesVigentes as $cohorte)
                            <tr>
                                <td><a href="{{ route('cohortes.show', $cohorte) }}">{{ $cohorte->nombre }}</a></td>
                                <td class="small">{{ $cohorte->programa->nombre }}</td>
                                <td class="small text-nowrap">{{ $cohorte->fecha_inicio->format('d/m/Y') }}</td>
                                <td class="text-center">{{ $cohorte->grupos_count }}</td>
                                <td><span class="badge text-bg-{{ $cohorte->estado->color() }}">{{ $cohorte->estado->etiqueta() }}</span></td>
                            </tr>
                        @empty
                            <tr><td colspan="5" class="text-center text-secondary py-4">No hay cohortes vigentes.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <div class="col-xl-4">
            <h5 class="mb-3">Grupos por estado</h5>
            <table class="table tabla-compacta mb-4">
                <tbody>
                    @forelse ($gruposPorEstado as $estado => $total)
                        @php $estadoGrupo = \App\Enums\EstadoGrupo::from($estado); @endphp
                        <tr>
                            <td><span class="badge text-bg-{{ $estadoGrupo->color() }} me-2">&nbsp;</span>{{ $estadoGrupo->etiqueta() }}</td>
                            <td class="text-end fw-semibold">{{ $total }}</td>
                        </tr>
                    @empty
                        <tr><td class="text-secondary">Todavía no hay grupos.</td></tr>
                    @endforelse
                </tbody>
            </table>

            <div class="d-flex justify-content-between align-items-baseline mb-2">
                <h5 class="mb-0">Actividad reciente</h5>
                <a href="{{ route('matriculas.index') }}" class="small">Ver todas</a>
            </div>
            <ul class="list-unstyled mb-0 bg-white border px-3">
                @forelse ($ultimasMatriculas as $matricula)
                    <li class="d-flex gap-3 py-3 {{ $loop->last ? '' : 'border-bottom' }}">
                        <span class="avatar flex-shrink-0">
                            {{ mb_strtoupper(mb_substr($matricula->estudiante->name, 0, 1).mb_substr($matricula->estudiante->apellidos ?? '', 0, 1)) }}
                        </span>
                        <div class="small">
                            <div><strong>{{ $matricula->estudiante->nombre_completo }}</strong> se inscribió en {{ $matricula->grupo->modulo->nombre }}</div>
                            <div class="text-secondary">
                                {{ $matricula->created_at->locale('es')->diffForHumans() }} &middot; {{ $matricula->origen->etiqueta() }}
                            </div>
                        </div>
                    </li>
                @empty
                    <li class="text-secondary py-3">Sin inscripciones todavía.</li>
                @endforelse
            </ul>
        </div>
    </div>

@endsection
