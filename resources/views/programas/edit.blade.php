@extends('layouts.app')

@section('titulo', 'Programa y módulos')

@section('content')

    <div class="encabezado-pagina">
        <div>
            <div class="antetitulo">Catálogo &middot; {{ $programa->codigo }}</div>
            <h1 class="mb-1">{{ $programa->nombre }}</h1>
            <p class="text-secondary mb-0">
                <span class="badge text-bg-{{ $programa->estado_comercial->color() }}">{{ $programa->estado_comercial->etiqueta() }}</span>
                Cambia los datos o los módulos y guarda. Todo se hace en esta pantalla.
            </p>
        </div>
        <a href="{{ route('programas.show', $programa) }}" class="btn btn-outline-secondary"><i class="bi bi-eye me-1"></i>Ver ficha y cohortes</a>
    </div>

    @include('programas.siguiente-paso', ['enEdicion' => true])

    @include('programas.formulario')

@endsection
