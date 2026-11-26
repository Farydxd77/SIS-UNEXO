@extends('layouts.app')

@section('titulo', 'Inicio')

@section('content')

    {{-- Portada: bienvenida sobria con las cifras a la derecha. --}}
    <section class="hero-unexo p-4 mb-4">
        <div class="row align-items-center g-4">
            <div class="col-lg-8">
                <h1 class="mb-2">Bienvenido a la formación continua UNEXO</h1>
                <p class="mb-3 text-secondary">
                    Programas y módulos en línea, con clases en vivo por Meet, docentes
                    especializados y seguimiento de tu avance académico.
                </p>
                <div class="d-flex flex-wrap gap-2">
                    <a href="#programas" class="btn btn-primary">Ver cursos</a>
                    @auth
                        <a href="{{ route('dashboard') }}" class="btn btn-outline-secondary">Ir a mi panel</a>
                    @else
                        <a href="{{ route('login') }}" class="btn btn-outline-secondary">Iniciar sesión</a>
                    @endauth
                </div>
            </div>
            <div class="col-lg-4">
                <div class="d-flex flex-column gap-3 border-start ps-lg-4">
                    <div class="cifra d-flex align-items-center gap-3">
                        <i class="bi bi-journal-bookmark"></i>
                        <div><div class="numero">{{ $programas->count() }}</div><div class="etiqueta">programas abiertos</div></div>
                    </div>
                    <div class="cifra d-flex align-items-center gap-3">
                        <i class="bi bi-calendar-event"></i>
                        <div><div class="numero">{{ $proximasCohortes->count() }}</div><div class="etiqueta">próximas cohortes</div></div>
                    </div>
                    <div class="cifra d-flex align-items-center gap-3">
                        <i class="bi bi-camera-video"></i>
                        <div><div class="numero">100%</div><div class="etiqueta">clases en vivo por Meet</div></div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section id="programas" class="mb-4">
        <h2 class="h3 border-bottom pb-2 mb-3">Cursos disponibles</h2>
        <div class="row g-3">
            @forelse ($programas as $programa)
                <div class="col-sm-6 col-xl-3">
                    <div class="card curso-tarjeta h-100">
                        <x-curso-imagen :semilla="$programa->id" :alto="120" />
                        <div class="card-body">
                            <div class="curso-categoria mb-1">Programa &middot; {{ $programa->codigo }}</div>
                            <div class="curso-nombre mb-2">{{ $programa->nombre }}</div>
                            <p class="card-text small text-secondary mb-0">{{ Str::limit($programa->descripcion, 140) }}</p>
                        </div>
                        <div class="card-footer bg-white d-flex justify-content-between small">
                            <span><i class="bi bi-book me-1"></i>{{ $programa->modulos_count }} módulo(s)</span>
                            <span class="fw-semibold">Bs {{ number_format($programa->precio_contado, 2) }}</span>
                        </div>
                    </div>
                </div>
            @empty
                <div class="col-12 text-secondary">No hay programas abiertos en este momento.</div>
            @endforelse
        </div>
    </section>

    <section class="mb-4">
        <h2 class="h3 border-bottom pb-2 mb-3">Próximas cohortes</h2>
        <div class="card shadow-sm">
            <div class="table-responsive">
                <table class="table tabla-compacta align-middle mb-0">
                    <thead class="table-light">
                        <tr>
                            <th>Cohorte</th>
                            <th>Programa</th>
                            <th>Inicio</th>
                            <th>Estado</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse ($proximasCohortes as $cohorte)
                            <tr>
                                <td class="fw-semibold">{{ $cohorte->nombre }}</td>
                                <td>{{ $cohorte->programa->nombre }}</td>
                                <td class="text-nowrap">{{ $cohorte->fecha_inicio->format('d/m/Y') }}</td>
                                <td>
                                    <span class="badge text-bg-{{ $cohorte->estado->color() }}">{{ $cohorte->estado->etiqueta() }}</span>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="4" class="text-center text-secondary py-4">Pronto anunciaremos nuevas cohortes.</td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
        <p class="small text-secondary mt-2">Para inscribirte, contacta con UNEXO.</p>
    </section>

@endsection
