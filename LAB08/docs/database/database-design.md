# Diseño de Base de Datos y Seguridad — HomeIT Care

## 1. Modelo NoSQL en Firebase Realtime Database
La estructura bajo `homeit/homes/home_demo/` está diseñada con ramas planas e indexadas para evitar descargas completas del árbol y mantener el consumo dentro de la cuota gratuita del plan Spark.

## 2. Índices (`.indexOn`)
- `devices`: `recognitionStatus`, `lastSeenAt`, `category`
- `telemetry/history/{network|environment|energy}`: `timestamp`
- `alerts`: `createdAt`, `status`, `priority`
- `commands`: `createdAt`, `status`, `equipmentId`
- `events`: `timestamp`, `category`

## 3. Política de retención y consultas acotadas
- La app consulta historial con `orderByChild('timestamp')`, `startAt(...)`, `endAt(...)` y `limitToLast(100)`.
- Los nodos escriben historial cada 45 s (configurable) para minimizar escrituras y ancho de banda.

## 4. Seguridad (`firebase/database.rules.json`)
- **Denegar por defecto:** `.read: false`, `.write: false` en la raíz.
- **Membresía obligatoria:** solo usuarios autenticados presentes en `members/{uid}` pueden leer. Nadie desde la app o los nodos puede modificar `members`.
- **Control de escritura por rol:**
  - `node_energy`: solo escribe `nodes/energy`, `equipment/*` (confirmación), `telemetry/current/energy`, `telemetry/history/energy`, `alerts`, `events`, actualización de `commands/*` existente y liberación de `pendingCommands/*`.
  - `node_gateway`: solo escribe `nodes/gateway`, `devices/*`, `telemetry/current/{network,environment}`, `telemetry/history/{network,environment}`, `alerts`, `events`.
  - `admin`: crea comandos `pending` nuevos, reserva `pendingCommands/*` libres, actualiza `configuration`, clasifica `devices/*` y actualiza `status` de `alerts/*` existentes.
- **Validación (`.validate`):** exige campos obligatorios, tipos numéricos/booleanos, rangos válidos (ej. `packetLossPct` 0–100, `voltageV` 0–300) y enumeraciones cerradas.
