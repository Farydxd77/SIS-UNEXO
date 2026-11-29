# API para el CRM (v1)

Integración entre el CRM y la plataforma académica. Son dos endpoints:

| Método | Ruta | Para qué |
|---|---|---|
| `GET` | `/api/v1/catalogo` | Consultar programas, cohortes y módulos abiertos (de aquí salen los ids) |
| `POST` | `/api/v1/matriculas` | Inscribir a una persona que ya pagó |

**Flujo:** el CRM consulta el catálogo → toma el id de la cohorte o del grupo → hace el `POST` de la matrícula con ese id.

## Base URL y autenticación

```
https://www.tecnoweb.org.bo/inf513/grupo06sc/proyecto2
```

> Servidor de la materia (tecnoweb), grupo 06sc. Todas las rutas de abajo van después de esta base.

Headers recomendados en todas las llamadas:

```
Accept: application/json
Content-Type: application/json
```

**Token:** por ahora la API está **abierta, sin token** (`CRM_API_REQUIERE_TOKEN=false`). Cuando se active (`true`), habrá que enviar:

```
Authorization: Bearer <token>
```

El token se genera en el servidor con `php artisan crm:token` y debe pertenecer a un administrador activo.

---

## 1. Catálogo — `GET /api/v1/catalogo`

No lleva body. Devuelve solo lo que está abierto. No incluye docente ni enlace de Meet.

```
GET https://www.tecnoweb.org.bo/inf513/grupo06sc/proyecto2/api/v1/catalogo
Accept: application/json
```

### Respuesta `200 OK`

```json
{
  "programas": [
    {
      "id": 1,
      "codigo": "PRG-001",
      "nombre": "Programa de ejemplo",
      "descripcion": "...",
      "precio_contado": 1500.0,
      "cantidad_modulos": 3,
      "modulos": [
        {
          "orden": 1,
          "id": 4,
          "codigo": "MOD-01",
          "nombre": "Módulo 1",
          "horas": 40,
          "requisitos": "..."
        }
      ],
      "cohortes": [
        {
          "id": 7,
          "nombre": "Cohorte 2026-II",
          "estado": "en_convocatoria",
          "fecha_inicio": "2026-11-02",
          "fecha_fin": "2027-03-15",
          "admite_inscripciones": true,
          "grupos": [
            {
              "id": 20,
              "nombre": "MOD-01 - Cohorte 2026-II",
              "modulo_codigo": "MOD-01",
              "estado": "en_convocatoria",
              "fecha_inicio": "2026-11-02",
              "fecha_fin": "2026-12-15",
              "cupo_maximo": 30,
              "cupos_disponibles": 25,
              "admite_inscripciones": true,
              "horarios": [
                { "dia_semana": 1, "dia": "Lunes", "hora_inicio": "19:00", "hora_fin": "21:00" }
              ]
            }
          ]
        }
      ]
    }
  ],
  "modulos_sueltos": [
    {
      "id": 4,
      "codigo": "MOD-01",
      "nombre": "Módulo 1",
      "descripcion": "...",
      "requisitos": "...",
      "horas": 40,
      "precio": 500.0,
      "grupos": [
        {
          "id": 12,
          "nombre": "MOD-01 - Grupo A",
          "modulo_codigo": "MOD-01",
          "estado": "en_convocatoria",
          "fecha_inicio": "2026-11-02",
          "fecha_fin": "2026-12-15",
          "cupo_maximo": 30,
          "cupos_disponibles": 18,
          "admite_inscripciones": true,
          "horarios": [
            { "dia_semana": 1, "dia": "Lunes", "hora_inicio": "19:00", "hora_fin": "21:00" }
          ]
        }
      ]
    }
  ]
}
```

### Qué id usar para inscribir

| Quiere comprar | Id a usar | En el POST |
|---|---|---|
| Programa completo | `programas[].cohortes[].id` | `"tipo": "cohorte"`, `"cohorte_id": <id>` |
| Módulo suelto | `modulos_sueltos[].grupos[].id` | `"tipo": "grupo"`, `"grupo_id": <id>` |

- Inscribir solo donde `admite_inscripciones` sea `true`.
- La inscripción a una cohorte es **todo o nada**: si algún grupo de la cohorte no acepta inscripciones (lleno o fuera de convocatoria), se rechaza la inscripción completa.

### Valores posibles de `estado`

- **Cohorte:** `planificado`, `en_convocatoria`, `en_curso`, `finalizado`, `cancelado`
- **Grupo:** `planificado`, `en_convocatoria`, `habilitado`, `en_curso`, `finalizado`, `cancelado`

---

## 2. Matrícula — `POST /api/v1/matriculas`

```
POST https://www.tecnoweb.org.bo/inf513/grupo06sc/proyecto2/api/v1/matriculas
Content-Type: application/json
Accept: application/json
```

> Las matrículas que llegan por la API quedan **activas** de inmediato. El CRM solo debe llamar a este endpoint **después de confirmar el pago**.

### Campos del body

| Campo | Obligatorio | Tipo | Notas |
|---|---|---|---|
| `crm_lead_id` | sí | string (máx. 100) | Id del lead en el CRM. El mismo lead puede inscribirse en **varios cursos distintos**, pero no dos veces en el mismo |
| `documento` | sí | string (máx. 30) | Con este dato se busca a la persona |
| `tipo` | sí | `"grupo"` \| `"cohorte"` | `grupo` = módulo suelto, `cohorte` = programa completo |
| `grupo_id` | si `tipo = grupo` | integer | Id de un grupo del catálogo |
| `cohorte_id` | si `tipo = cohorte` | integer | Id de una cohorte del catálogo |
| `acepto_requisitos` | sí | boolean | Debe ser `true` |
| `name` | solo si el documento **no existe** | string (máx. 255) | Nombre |
| `apellidos` | solo si el documento **no existe** | string (máx. 255) | Apellidos |
| `email` | solo si el documento **no existe** | email (máx. 255) | No puede pertenecer a otro usuario |
| `telefono` | solo si el documento **no existe** | string (máx. 30) | Teléfono |

Si la persona ya existe (mismo `documento`), se reutiliza y no hace falta enviar sus datos.

### Un lead en varios cursos

Una persona puede cursar varios programas o módulos a la vez (por ejemplo, el programa de Análisis de Datos los lunes, miércoles y viernes, y un módulo suelto de Seguridad los martes y jueves). Se envía un `POST` por cada curso, **con el mismo `crm_lead_id`**:

| Envío | Resultado |
|---|---|
| `LEAD-50` + `cohorte_id: 1` (Análisis de Datos) | `201` inscrito |
| `LEAD-50` + `grupo_id: 9` (módulo suelto, otros días) | `201` inscrito |
| `LEAD-50` + `cohorte_id: 1` otra vez | `422` "El lead LEAD-50 del CRM ya está inscrito en ese curso." (evita duplicados si el CRM reintenta) |
| `LEAD-50` + un curso que **se dicta a la misma hora** que otro que ya cursa | `422` "… choca en horario con …, que ya cursa." |

### Ejemplo A — Módulo suelto, persona nueva

```json
{
  "crm_lead_id": "LEAD-12345",
  "documento": "12345678",
  "tipo": "grupo",
  "grupo_id": 12,
  "acepto_requisitos": true,
  "name": "Juan",
  "apellidos": "Pérez Gómez",
  "email": "juan.perez@example.com",
  "telefono": "+591 70000000"
}
```

### Ejemplo B — Programa completo, persona que ya existe

```json
{
  "crm_lead_id": "LEAD-12346",
  "documento": "12345678",
  "tipo": "cohorte",
  "cohorte_id": 7,
  "acepto_requisitos": true
}
```

### Ejemplo con cURL

```bash
curl -X POST https://www.tecnoweb.org.bo/inf513/grupo06sc/proyecto2/api/v1/matriculas \
  -H "Content-Type: application/json" \
  -H "Accept: application/json" \
  -d '{
    "crm_lead_id": "LEAD-12345",
    "documento": "12345678",
    "tipo": "grupo",
    "grupo_id": 12,
    "acepto_requisitos": true,
    "name": "Juan",
    "apellidos": "Pérez Gómez",
    "email": "juan.perez@example.com",
    "telefono": "+591 70000000"
  }'
```

### Respuesta `201 Created`

```json
{
  "usuario": {
    "id": 25,
    "documento": "12345678",
    "nombre": "Juan Pérez Gómez",
    "email": "juan.perez@example.com",
    "password_temporal": "xY7kP2qR"
  },
  "matriculas": [
    {
      "id": 101,
      "estado": "activa",
      "origen": "api",
      "crm_lead_id": "LEAD-12345",
      "grupo": {
        "id": 12,
        "nombre": "MOD-01 - Grupo A",
        "modulo": "MOD-01",
        "cohorte_id": null,
        "fecha_inicio": "2026-11-02",
        "fecha_fin": "2026-12-15",
        "enlace_meet": "https://meet.google.com/..."
      }
    }
  ]
}
```

- `password_temporal` solo viene cuando la cuenta se acaba de crear. Si la persona ya existía, viene `null`. Esa persona debe cambiar la contraseña al ingresar por primera vez.
- Con `tipo = cohorte`, `matriculas` trae **una entrada por cada grupo** de la cohorte.
- Estados posibles de una matrícula: `reservada`, `activa`, `retirada`, `finalizada`, `anulada`.

### Errores

**`422` — error de validación** (formato estándar de Laravel):

```json
{
  "message": "Ese correo ya pertenece a otro usuario con distinto documento.",
  "errors": {
    "email": ["Ese correo ya pertenece a otro usuario con distinto documento."]
  }
}
```

Mensajes de validación posibles:

| Campo | Mensaje |
|---|---|
| `crm_lead_id` | El id del lead del CRM es obligatorio. |
| `documento` | El documento de la persona es obligatorio. |
| `tipo` | Elige si se inscribe a un modulo suelto o al programa completo. |
| `grupo_id` | Elige el grupo. |
| `cohorte_id` | Elige la cohorte. |
| `acepto_requisitos` | La persona debe aceptar los requisitos del modulo para inscribirse. |
| `name` / `apellidos` / `email` / `telefono` | La persona no esta registrada: el … es obligatorio. |
| `email` | El correo no tiene un formato valido. / Ese correo ya pertenece a otro usuario con distinto documento. |

**`422` — regla de negocio** (por ejemplo: grupo lleno, fuera de convocatoria, el lead ya está inscrito en ese curso o el horario choca con otro curso que ya cursa):

```json
{ "message": "Texto con el motivo del rechazo" }
```

**`401` / `403`:** solo cuando el token esté activado (falta el token, el token no es de un administrador activo o no tiene el permiso de la ruta).

---

> Los valores de los ejemplos (ids, nombres, precios, fechas) son ilustrativos; los nombres de los campos y la estructura son los reales.
