<?php

namespace Tests\Feature;

use App\Enums\EstadoMatricula;
use App\Models\Matricula;
use App\Models\MetodoPago;
use App\Models\Pago;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreaUsuariosConRol;
use Tests\TestCase;

/**
 * Metodos de pago, pago unico con la pasarela simulada y aislamiento entre usuarios.
 */
class ApiPagosTest extends TestCase
{
    use CreaUsuariosConRol, RefreshDatabase;

    /**
     * @param  array<string, mixed>  $cambios
     * @return array<string, mixed>
     */
    private function tarjeta(array $cambios = []): array
    {
        return array_merge([
            'tipo' => 'tarjeta',
            'numero' => '4111 1111 1111 1111',
            'cvv' => '123',
            'titular' => 'Ana Pérez',
            'mes_vencimiento' => 12,
            'anio_vencimiento' => now()->year + 2,
        ], $cambios);
    }

    public function test_registra_una_tarjeta_guardando_solo_marca_y_ultimos_digitos(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->postJson('/api/v1/pagos/metodos', $this->tarjeta())
            ->assertCreated()
            ->assertJsonPath('data.marca', 'visa')
            ->assertJsonPath('data.ultimos_digitos', '1111')
            ->assertJsonPath('data.predeterminado', true)
            ->assertJsonMissingPath('data.numero')
            ->assertJsonMissingPath('data.cvv');

        $metodo = MetodoPago::where('user_id', $estudiante->id)->sole();
        $this->assertStringNotContainsString('4111111111111111', json_encode($metodo->getAttributes()));
        $this->assertArrayNotHasKey('cvv', $metodo->getAttributes());
        $this->assertArrayNotHasKey('numero', $metodo->getAttributes());
    }

    public function test_un_numero_que_no_cumple_luhn_se_rechaza_en_espanol(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->postJson('/api/v1/pagos/metodos', $this->tarjeta(['numero' => '4111111111111112']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['numero' => 'El número de tarjeta no es válido.']);

        $this->assertDatabaseCount('metodos_pago', 0);
    }

    public function test_rechaza_tarjeta_vencida_y_cvv_de_largo_incorrecto(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->postJson('/api/v1/pagos/metodos', $this->tarjeta([
            'mes_vencimiento' => now()->subMonth()->month,
            'anio_vencimiento' => now()->subMonth()->year,
        ]))->assertJsonValidationErrors(['mes_vencimiento' => 'La tarjeta está vencida.']);

        $this->postJson('/api/v1/pagos/metodos', $this->tarjeta(['numero' => '378282246310005', 'cvv' => '123']))
            ->assertJsonValidationErrors(['cvv' => 'El CVV debe tener 4 dígitos para esta tarjeta.']);
    }

    public function test_marcar_predeterminado_deja_uno_solo(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $primero = MetodoPago::factory()->for($estudiante, 'usuario')->create();
        $segundo = MetodoPago::factory()->qr()->for($estudiante, 'usuario')->create(['predeterminado' => false]);

        $this->patchJson("/api/v1/pagos/metodos/{$segundo->id}/predeterminado")->assertOk();

        $this->assertFalse($primero->fresh()->predeterminado);
        $this->assertTrue($segundo->fresh()->predeterminado);
    }

    public function test_eliminar_un_metodo_con_pagos_solo_lo_desactiva(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $conPagos = MetodoPago::factory()->for($estudiante, 'usuario')->create();
        Pago::factory()->create(['user_id' => $estudiante->id, 'metodo_pago_id' => $conPagos->id]);
        $sinPagos = MetodoPago::factory()->qr()->for($estudiante, 'usuario')->create(['predeterminado' => false]);

        $this->deleteJson("/api/v1/pagos/metodos/{$conPagos->id}")->assertOk();
        $this->deleteJson("/api/v1/pagos/metodos/{$sinPagos->id}")->assertOk();

        $this->assertFalse($conPagos->fresh()->activo);
        $this->assertModelMissing($sinPagos);
        $this->getJson('/api/v1/pagos/metodos')->assertJsonCount(0, 'data');
    }

    public function test_pago_unico_aprobado_genera_codigo_de_transaccion(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->for($estudiante, 'usuario')->create();

        $respuesta = $this->postJson('/api/v1/pagos', [
            'metodo_pago_id' => $metodo->id,
            'concepto' => 'Certificado',
            'monto' => 150.5,
        ])->assertCreated()->assertJsonPath('data.estado', 'aprobado');

        $this->assertMatchesRegularExpression('/^TX-\d{8}-[A-Z0-9]{10}$/', $respuesta->json('data.codigo_transaccion'));
        $this->assertDatabaseHas('pagos', ['user_id' => $estudiante->id, 'monto' => 150.5, 'moneda' => 'BOB', 'estado' => 'aprobado']);
    }

    public function test_la_tarjeta_terminada_en_0002_es_rechazada_por_fondos_insuficientes(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->fondosInsuficientes()->for($estudiante, 'usuario')->create();

        $this->postJson('/api/v1/pagos', ['metodo_pago_id' => $metodo->id, 'concepto' => 'Certificado', 'monto' => 100])
            ->assertCreated()
            ->assertJsonPath('data.estado', 'rechazado')
            ->assertJsonPath('data.mensaje', 'Fondos insuficientes.');

        $this->getJson('/api/v1/pagos/resumen')->assertJsonPath('total_pagado', 0);
    }

    public function test_pagar_una_matricula_reservada_la_activa_y_no_se_paga_dos_veces(): void
    {
        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $metodo = MetodoPago::factory()->for($estudiante, 'usuario')->create();
        $matricula = Matricula::factory()->for($estudiante, 'estudiante')->create();
        $precio = (float) $matricula->grupo->modulo->precio;

        $this->postJson('/api/v1/pagos', ['metodo_pago_id' => $metodo->id, 'matricula_id' => $matricula->id])
            ->assertCreated()
            ->assertJsonPath('data.estado', 'aprobado')
            ->assertJsonPath('data.monto', $precio);

        $this->assertSame(EstadoMatricula::Activa, $matricula->fresh()->estado);

        $this->postJson('/api/v1/pagos', ['metodo_pago_id' => $metodo->id, 'matricula_id' => $matricula->id])
            ->assertJsonValidationErrors(['matricula_id' => 'Esta matrícula ya está pagada.']);
    }

    public function test_no_puede_ver_ni_usar_datos_de_otro_usuario(): void
    {
        $ajeno = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        $metodoAjeno = MetodoPago::factory()->for($ajeno, 'usuario')->create();
        Pago::factory()->create(['user_id' => $ajeno->id, 'metodo_pago_id' => $metodoAjeno->id]);
        $matriculaAjena = Matricula::factory()->for($ajeno, 'estudiante')->create();

        $estudiante = $this->actuarComo(User::ROL_ESTUDIANTE);
        $propio = MetodoPago::factory()->for($estudiante, 'usuario')->create();

        $this->getJson('/api/v1/pagos/metodos')->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $propio->id);
        $this->getJson('/api/v1/pagos/mis-pagos')->assertJsonCount(0, 'data');
        $this->postJson('/api/v1/pagos', ['metodo_pago_id' => $metodoAjeno->id, 'concepto' => 'X', 'monto' => 10])->assertNotFound();
        $this->postJson('/api/v1/pagos', ['metodo_pago_id' => $propio->id, 'matricula_id' => $matriculaAjena->id])->assertNotFound();
        $this->patchJson("/api/v1/pagos/metodos/{$metodoAjeno->id}/predeterminado")->assertNotFound();
        $this->deleteJson("/api/v1/pagos/metodos/{$metodoAjeno->id}")->assertNotFound();

        $this->assertDatabaseCount('pagos', 1);
        $this->assertTrue($metodoAjeno->fresh()->activo);
    }

    public function test_el_docente_no_tiene_acceso_a_pagos(): void
    {
        $this->actuarComo(User::ROL_DOCENTE);

        $this->getJson('/api/v1/pagos/metodos')->assertForbidden();
        $this->postJson('/api/v1/pagos', [])->assertForbidden();
        $this->getJson('/api/v1/pagos/transacciones')->assertForbidden();
        $this->getJson('/api/v1/pagos/estadisticas')->assertForbidden();
    }

    public function test_el_estudiante_no_ve_las_transacciones_de_todos(): void
    {
        $this->actuarComo(User::ROL_ESTUDIANTE);

        $this->getJson('/api/v1/pagos/transacciones')->assertForbidden();
    }

    public function test_el_administrador_filtra_transacciones_y_ve_estadisticas(): void
    {
        $estudiante = $this->crearUsuarioConRol(User::ROL_ESTUDIANTE);
        Pago::factory()->create(['user_id' => $estudiante->id, 'monto' => 300]);
        Pago::factory()->rechazado()->create(['user_id' => $estudiante->id, 'monto' => 80]);
        $this->actuarComo(User::ROL_ADMINISTRADOR);

        $this->getJson('/api/v1/pagos/transacciones?estado=rechazado')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.usuario.id', $estudiante->id);

        $this->getJson('/api/v1/pagos/estadisticas?meses=6')
            ->assertOk()
            ->assertJsonPath('total_recaudado', 300)
            ->assertJsonPath('aprobados', 1)
            ->assertJsonPath('rechazados', 1)
            ->assertJsonPath('tasa_aprobacion', 50)
            ->assertJsonCount(6, 'ingresos_por_mes')
            ->assertJsonPath('ingresos_por_mes.5', ['mes' => now()->format('Y-m'), 'total' => 300, 'cantidad' => 1])
            ->assertJsonPath('por_metodo.0', ['tipo' => 'tarjeta', 'etiqueta' => 'Tarjeta', 'cantidad' => 1, 'total' => 300]);
    }
}
