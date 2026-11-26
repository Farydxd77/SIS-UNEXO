@extends('layouts.app')

@section('titulo', 'Iniciar sesión')

@section('content')

    <div class="acceso">
        <div class="panel-marca">
            <x-logo variante="vertical" :alto="120" lema tono="claro" />
            <div>
                <p class="fw-semibold text-white mb-1">Sistema académico de formación continua</p>
                <p>Programas, cohortes, matrículas y notas en un solo lugar. Clases en vivo por Meet.</p>
            </div>
        </div>

        <div class="panel-form">
            <h1>Iniciar sesión</h1>
            <p class="text-secondary mb-4">Ingresa con tu correo y contraseña.</p>

            <form action="{{ route('login') }}" method="POST">
                @csrf

                <div class="mb-3">
                    <label for="email" class="form-label">Correo electrónico</label>
                    <input type="email"
                           class="form-control @error('email') is-invalid @enderror"
                           id="email" name="email"
                           value="{{ old('email') }}"
                           autocomplete="username"
                           required autofocus>
                    @error('email')
                        <div class="invalid-feedback">{{ $message }}</div>
                    @enderror
                </div>

                <div class="mb-3">
                    <label for="password" class="form-label">Contraseña</label>
                    <input type="password"
                           class="form-control @error('password') is-invalid @enderror"
                           id="password" name="password"
                           autocomplete="current-password"
                           required>
                    @error('password')
                        <div class="invalid-feedback">{{ $message }}</div>
                    @enderror
                </div>

                <div class="d-flex justify-content-between align-items-center mb-4">
                    <div class="form-check">
                        <input type="checkbox" class="form-check-input" id="recordarme" name="recordarme" value="1">
                        <label class="form-check-label" for="recordarme">Recordarme</label>
                    </div>
                    <a href="{{ route('password.request') }}">¿Olvidaste tu contraseña?</a>
                </div>

                <button type="submit" class="btn btn-primary btn-lg w-100">Acceder</button>
            </form>
        </div>
    </div>

@endsection
