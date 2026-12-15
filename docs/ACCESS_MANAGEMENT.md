# Gestión centralizada de accesos desde Command Center

Estado: implementada para CleanSheet y PurgeDoc (2026-12-15). SecureFlow: solo preparada, no implementada.

## Qué hace
Sección **Accesos** (`/access`): consulta de solicitudes por producto y estado, historial, aprobación, rechazo,
invitación directa y listado de invitaciones. Toda decisión envía el correo correspondiente a la persona.

## Qué no hace (a propósito)
Command Center no decide ni duplica políticas de admisión. Cada producto conserva su modelo y expone una API de operador
(`/api/auth/operator/*`) que llama a la misma lógica que su CLI y su API de administración
(`access_journey.decide_access_request`, `invite_directly`). Cambiar la política de un producto no exige tocar la consola.

## Arquitectura
```
Navegador (sección Accesos) ──► server/accessAdmin.mjs ──► API de operador del producto ──► lógica de admisión del producto
                                  (credencial solo en servidor)                                (whitelist, Identity, correo vía relay)
```
- Credencial por producto (`COMMAND_CENTER_ACCESS_<PRODUCTO>_TOKEN`); el producto solo guarda su SHA-256
  (`OPERATOR_ACCESS_TOKEN_SHA256`). Sin configurar, la API de operador responde 404 y la consola queda deshabilitada.
- Escrituras: POST + cabecera `X-Anclora-Console` + mismo origen. Auditoría sin datos personales.
- Avisos de nuevas solicitudes: `ACCESS_REQUEST_NOTIFY_EMAILS` en cada producto (separado de `AUTH_ADMIN_EMAILS`), enviados por
  el relay de Identity, que solo permite esos destinatarios por aplicación (`ownerRecipients`).

## Modelos de admisión y su adaptador
| Modelo | Productos | Estado en la consola |
| --- | --- | --- |
| `invitation-whitelist` (cuenta local + whitelist activa; Identity por vinculación explícita) | CleanSheet, PurgeDoc | Conectado |
| Registro verificado en Identity (alta pública) | Advisor, Impulso, ShiftImport | No requiere aprobación: no aplica |
| Membresía de aplicación en Identity (aprobación del propietario/organización) | Nexus, GuestHub, Data Lab | Pendiente: adaptador que use la API de administración de membresías de Identity |
| Alta en primer acceso con correo verificado | EnergyScan | No requiere aprobación: no aplica |

## Integración comercial con SecureFlow (no implementada)
- PurgeDoc es la etapa *Protect* de SecureFlow: el derecho de uso vendrá de un *entitlement* comercial, no de una invitación suelta.
- Punto de extensión: `admission.kind` en `server/accessAdmin.mjs`. Un adaptador futuro resolverá derechos (plan, plazas,
  vigencia) contra SecureFlow y aprobará mediante la misma API de operador del producto, de modo que la admisión siga
  siendo local a cada producto.
- La solicitud de acceso podrá enlazarse con un pedido/plan sin cambiar el esquema actual: basta añadir un identificador
  externo opcional a `auth_access_requests` cuando exista el contrato comercial.
- Decisiones abiertas para ese momento: quién aprueba (operador vs. automático por plan), caducidad del acceso y facturación.
