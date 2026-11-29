<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Transacciones procesadas por la pasarela (aprobadas o rechazadas).
 * Nunca se borran: son el historial contable.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pagos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('metodo_pago_id')->constrained('metodos_pago')->restrictOnDelete();
            $table->foreignId('plan_pago_id')->nullable()->constrained('planes_pago')->nullOnDelete();
            $table->foreignId('cuota_id')->nullable()->constrained('cuotas')->nullOnDelete();
            $table->foreignId('matricula_id')->nullable()->constrained('matriculas')->nullOnDelete();
            $table->string('concepto', 150);
            $table->decimal('monto', 12, 2);
            $table->char('moneda', 3)->default('BOB');
            $table->string('estado', 20);
            $table->string('codigo_transaccion', 40)->unique();
            $table->string('mensaje_pasarela')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
            $table->index(['estado', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pagos');
    }
};
