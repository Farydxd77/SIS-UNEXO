<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Metodos de pago de cada usuario (tarjeta, QR simple o transferencia).
 * De una tarjeta SOLO se guarda la marca, los ultimos 4 digitos, el titular
 * y el vencimiento: nunca el numero completo ni el CVV.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('metodos_pago', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('tipo', 20);
            $table->string('alias', 60);
            $table->string('marca', 20)->nullable();
            $table->char('ultimos_digitos', 4)->nullable();
            $table->string('titular', 120)->nullable();
            $table->unsignedTinyInteger('mes_vencimiento')->nullable();
            $table->unsignedSmallInteger('anio_vencimiento')->nullable();
            $table->boolean('predeterminado')->default(false);
            $table->boolean('activo')->default(true);
            $table->timestamps();

            $table->index(['user_id', 'activo']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('metodos_pago');
    }
};
