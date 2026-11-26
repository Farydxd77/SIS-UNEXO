@extends('layouts.app')

@section('titulo', 'Olvidaste tu contraseña')

@section('content')

    <div class="row justify-content-center py-lg-4">
        <div class="col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div class="card p-3 p-md-4">
                <div class="text-center mb-4">
                    <span class="logo-unexo"><i class="bi bi-mortarboard-fill birrete"></i><span class="marca" style="font-size: 2.2rem">unexo</span></span>
                    <h1 class="mt-3 mb-1" style="font-size: 1.6rem">¿Olvidaste tu contraseña?</h1>
                    <div class="small text-secondary">
                        Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva.
                    </div>
                </div>

                <form action="{{ route('password.email') }}" method="POST">
                    @csrf

                    <div class="mb-3">
                        <label for="email" class="form-label visually-hidden">Correo</label>
                        <input type="email"
                               class="form-control form-control-lg @error('email') is-invalid @enderror"
                               id="email" name="email" placeholder="Correo"
                               value="{{ old('email') }}"
                               required autofocus>
                        @error('email')
                            <div class="invalid-feedback">{{ $message }}</div>
                        @enderror
                    </div>

                    <button type="submit" class="btn btn-primary btn-lg w-100">Enviar enlace</button>
                </form>

                <hr class="my-4">
                <p class="small text-center mb-0">
                    <a href="{{ route('login') }}">Volver a iniciar sesión</a>
                </p>
            </div>
        </div>
    </div>

@endsection
