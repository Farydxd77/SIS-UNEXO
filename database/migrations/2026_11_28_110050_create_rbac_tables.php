<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Matriz de control de acceso (RBAC): permisos por recurso/accion,
 * su asignacion a roles y el menu dinamico que se arma desde la base.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('permisos', function (Blueprint $table) {
            $table->id();
            // Formato recurso.accion, por ejemplo "usuarios.gestionar".
            $table->string('clave', 60)->unique();
            $table->string('nombre', 100);
            $table->string('recurso', 40);
            $table->string('descripcion')->nullable();
            $table->timestamps();
        });

        Schema::create('rol_permiso', function (Blueprint $table) {
            $table->foreignId('rol_id')->constrained('roles')->cascadeOnDelete();
            $table->foreignId('permiso_id')->constrained('permisos')->cascadeOnDelete();
            $table->primary(['rol_id', 'permiso_id']);
        });

        Schema::create('menu_items', function (Blueprint $table) {
            $table->id();
            $table->string('texto', 60);
            $table->string('ruta', 120)->unique();
            $table->string('icono', 16)->nullable();
            $table->string('seccion', 30)->default('principal');
            $table->unsignedSmallInteger('orden')->default(0);
            // Se muestra solo a los roles que tienen este permiso.
            $table->foreignId('permiso_id')->constrained('permisos')->cascadeOnDelete();
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->index(['seccion', 'orden']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('menu_items');
        Schema::dropIfExists('rol_permiso');
        Schema::dropIfExists('permisos');
    }
};
