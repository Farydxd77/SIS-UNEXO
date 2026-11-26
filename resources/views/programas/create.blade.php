@extends('layouts.app')

@section('titulo', 'Nuevo programa')

@section('content')

    <div class="encabezado-pagina">
        <div>
            <div class="antetitulo">Catálogo</div>
            <h1 class="mb-1">Nuevo programa</h1>
            <p class="text-secondary mb-0">
                Llena los datos a la izquierda y arma sus módulos a la derecha. Todo se guarda junto, en esta pantalla.
            </p>
        </div>
    </div>

    @include('programas.formulario', ['programa' => null])

@endsection
