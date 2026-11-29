<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Capa de presentacion: React SPA
|--------------------------------------------------------------------------
| Laravel solo entrega el HTML base (resources/views/spa.blade.php);
| React Router resuelve cada pantalla en el navegador y todos los datos
| viajan por la API REST (/api/v1, ver routes/api.php).
|
| 'login' debe existir con ese nombre: es a donde Laravel manda a quien
| llega sin sesion, y el enlace de los correos de matricula.
*/
Route::view('/login', 'spa')->name('login');

// Todo lo que no sea la API, el chequeo de salud ni archivos estaticos.
Route::view('/{ruta?}', 'spa')
    ->where('ruta', '^(?!api(/|$)|up$|build/|storage/).*$')
    ->name('spa');
