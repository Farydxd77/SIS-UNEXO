<?php

/*
|--------------------------------------------------------------------------
| Control de acceso (RBAC) y menu
|--------------------------------------------------------------------------
| Que puede hacer cada rol y que opciones de menu ve. El rol de cada
| usuario esta en la base (users.rol_id); lo que ese rol puede hacer se
| define aqui.
|
| - Las rutas de la API se protegen con middleware('permiso:clave').
| - GET /api/v1/menu devuelve las opciones cuyo permiso tiene el rol.
| - El frontend oculta lo que no corresponde; el servidor responde 403.
*/
return [

    /*
    | Permisos: clave "recurso.accion" => [descripcion, recurso].
    */
    'permisos' => [
        'oferta.ver' => ['Ver la oferta académica', 'oferta'],
        'cursos.ver' => ['Ver mis cursos', 'cursos'],
        'cuenta.gestionar' => ['Gestionar mi cuenta', 'cuenta'],
        'notas.registrar' => ['Registrar notas de sus grupos', 'notas'],
        'pagos.propios' => ['Gestionar mis métodos de pago, pagos y planes', 'pagos'],
        'pagos.gestionar' => ['Ver y administrar todos los pagos y planes', 'pagos'],
        'usuarios.gestionar' => ['Crear y editar usuarios', 'usuarios'],
        'roles.gestionar' => ['Gestionar roles', 'roles'],
        'catalogo.gestionar' => ['Gestionar programas y módulos', 'catalogo'],
        'cohortes.gestionar' => ['Gestionar cohortes, grupos y horarios', 'cohortes'],
        'matriculas.gestionar' => ['Gestionar matrículas', 'matriculas'],
        'analitica.ver' => ['Ver estadísticas y reportes del negocio y de accesos', 'analitica'],
        'bitacora.ver' => ['Consultar la bitácora de auditoría', 'bitacora'],
    ],

    /*
    | Matriz de acceso: nombre del rol => permisos ('*' = todos).
    */
    'roles' => [
        // Todo menos pagos.propios: el administrador no paga cursos, los gestiona.
        'administrador' => ['oferta.ver', 'cursos.ver', 'cuenta.gestionar', 'notas.registrar', 'pagos.gestionar', 'usuarios.gestionar', 'roles.gestionar', 'catalogo.gestionar', 'cohortes.gestionar', 'matriculas.gestionar', 'analitica.ver', 'bitacora.ver'],
        'docente' => ['oferta.ver', 'cursos.ver', 'cuenta.gestionar', 'notas.registrar'],
        'estudiante' => ['oferta.ver', 'cursos.ver', 'cuenta.gestionar', 'pagos.propios'],
    ],

    /*
    | Menu lateral (mismo orden y areas que el diseno original).
    | Cada opcion se muestra solo si el rol tiene su permiso. Las areas de
    | administracion tienen subpaginas (se ven como pestanas en la pagina).
    */
    'menu' => [
        // Mi espacio
        ['texto' => 'Área personal', 'ruta' => '/area-personal', 'icono' => 'bi-person-workspace', 'seccion' => 'principal', 'permiso' => 'cuenta.gestionar'],
        ['texto' => 'Mis cursos', 'ruta' => '/mis-cursos', 'icono' => 'bi-journal-text', 'seccion' => 'principal', 'permiso' => 'cursos.ver'],
        ['texto' => 'Oferta académica', 'ruta' => '/oferta', 'icono' => 'bi-mortarboard', 'seccion' => 'principal', 'permiso' => 'oferta.ver'],
        ['texto' => 'Mis pagos', 'ruta' => '/pagos', 'icono' => 'bi-credit-card', 'seccion' => 'principal', 'permiso' => 'pagos.propios'],
        ['texto' => 'Página principal', 'ruta' => '/', 'icono' => 'bi-house', 'seccion' => 'principal', 'permiso' => 'cuenta.gestionar'],

        // Administracion
        ['texto' => 'Panel general', 'ruta' => '/dashboard', 'icono' => 'bi-speedometer2', 'seccion' => 'administracion', 'permiso' => 'analitica.ver', 'hijos' => [
            ['texto' => 'Panel general', 'ruta' => '/dashboard'],
            ['texto' => 'Estadísticas', 'ruta' => '/analitica'],
        ]],
        ['texto' => 'Usuarios', 'ruta' => '/usuarios', 'icono' => 'bi-people', 'seccion' => 'administracion', 'permiso' => 'usuarios.gestionar', 'hijos' => [
            ['texto' => 'Usuarios', 'ruta' => '/usuarios'],
            ['texto' => 'Roles', 'ruta' => '/roles', 'permiso' => 'roles.gestionar'],
        ]],
        ['texto' => 'Catálogo', 'ruta' => '/programas', 'icono' => 'bi-journal-bookmark', 'seccion' => 'administracion', 'permiso' => 'catalogo.gestionar', 'hijos' => [
            ['texto' => 'Programas', 'ruta' => '/programas'],
            ['texto' => 'Módulos', 'ruta' => '/modulos'],
        ]],
        ['texto' => 'Planificación', 'ruta' => '/cohortes', 'icono' => 'bi-calendar3', 'seccion' => 'administracion', 'permiso' => 'cohortes.gestionar', 'hijos' => [
            ['texto' => 'Cohortes', 'ruta' => '/cohortes'],
            ['texto' => 'Historial de cohortes', 'ruta' => '/cohortes?vista=historial'],
            ['texto' => 'Grupos', 'ruta' => '/grupos'],
        ]],
        ['texto' => 'Matrículas', 'ruta' => '/matriculas', 'icono' => 'bi-person-check', 'seccion' => 'administracion', 'permiso' => 'matriculas.gestionar', 'hijos' => [
            ['texto' => 'Matrículas', 'ruta' => '/matriculas'],
            ['texto' => 'Inscribir alumno', 'ruta' => '/matriculas/nueva'],
        ]],
        ['texto' => 'Pagos', 'ruta' => '/pagos/administrar', 'icono' => 'bi-cash-coin', 'seccion' => 'administracion', 'permiso' => 'pagos.gestionar'],
        ['texto' => 'Reportes', 'ruta' => '/reportes', 'icono' => 'bi-file-earmark-bar-graph', 'seccion' => 'administracion', 'permiso' => 'analitica.ver'],
        ['texto' => 'Bitácora', 'ruta' => '/bitacora', 'icono' => 'bi-shield-check', 'seccion' => 'administracion', 'permiso' => 'bitacora.ver'],
    ],
];
