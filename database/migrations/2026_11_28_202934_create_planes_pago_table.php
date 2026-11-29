<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Plan de pagos en cuotas de un usuario, opcionalmente ligado a una matricula.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('planes_pago', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('matricula_id')->nullable()->constrained('matriculas')->nullOnDelete();
            $table->string('concepto', 150);
            $table->decimal('monto_total', 12, 2);
            $table->unsignedSmallInteger('cantidad_cuotas');
            $table->string('frecuencia', 20)->default('mensual');
            $table->date('fecha_inicio');
            $table->string('estado', 20)->default('vigente');
            $table->timestamps();

            $table->index(['user_id', 'estado']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('planes_pago');
    }
};
