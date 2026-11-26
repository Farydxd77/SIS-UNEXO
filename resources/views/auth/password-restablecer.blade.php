@extends('layouts.app')

@section('titulo', 'Crear contraseña nueva')

@section('content')

    <div class="row justify-content-center py-lg-4">
        <div class="col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div class="card p-3 p-md-4">
                <div class="text-center mb-4">
                    <span class="logo-unexo"><i class="bi bi-mortarboard-fill birrete"></i><span class="marca" style="font-size: 2.2rem">unexo</span></span>
                    <h1 class="mt-3 mb-1" style="font-size: 1.6rem">Crear contraseña nueva</h1>
                </div>

                <form action="{{ route('password.store') }}" method="POST">
                    @csrf
                    <input type="hidden" name="token" value="{{ $token }}">

                    <div class="mb-3">
                        <label for="email" class="form-label">Correo</label>
                        <input type="email"
                               class="form-control @error('email') is-invalid @enderror"
                               id="email" name="email"
                               value="{{ old('email', $email) }}"
                               required>
                        @error('email')
                            <div class="invalid-feedback">{{ $message }}</div>
                        @enderror
                    </div>

                    <div class="mb-3">
                        <label for="password" class="form-label">Nueva contraseña</label>
                        <input type="password"
                               class="form-control @error('password') is-invalid @enderror"
                               id="password" name="password" required autofocus>
                        @error('password')
                            <div class="invalid-feedback">{{ $message }}</div>
                        @enderror
                        <div class="form-text">Mínimo 8 caracteres.</div>
                    </div>

                    <div class="mb-3">
                        <label for="password_confirmation" class="form-label">Repetir la nueva</label>
                        <input type="password" class="form-control"
                               id="password_confirmation" name="password_confirmation" required>
                    </div>

                    <button type="submit" class="btn btn-primary btn-lg w-100">Guardar contraseña</button>
                </form>
            </div>
        </div>
    </div>

@endsection
