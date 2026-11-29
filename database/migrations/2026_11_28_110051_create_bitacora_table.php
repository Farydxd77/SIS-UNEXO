<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Bitacora de auditoria: inicios de sesion exitosos y fallidos, cierres
 * de sesion y cada acceso a un recurso de la API (con IP y codigo HTTP).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bitacora', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('evento', 30);
            // Correo escrito en un intento fallido (puede no existir como usuario).
            $table->string('email')->nullable();
            $table->string('ip', 45)->nullable();
            $table->string('user_agent')->nullable();
            $table->string('metodo', 10)->nullable();
            $table->string('recurso')->nullable();
            $table->unsignedSmallInteger('codigo_estado')->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['evento', 'created_at']);
            $table->index('recurso');
            $table->index('ip');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bitacora');
    }
};
