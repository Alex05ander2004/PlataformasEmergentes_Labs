# Ficha de Usabilidad y Accesibilidad — HomeIT Care (`LAB08`)

**Última actualización:** 2026-11-28

---

## 1. Verificación de diseño y accesibilidad (local)

| Criterio | Requerimiento | Verificación en código |
|---|---|---|
| Idioma español comprensible | `RFF-005`, `RNF-013` | Toda la UI, etiquetas, errores y recomendaciones están en español claro. |
| No depender solo del color | `RNF-016` | `StatusIndicator` combina color, icono y texto explícito en todas las tarjetas. |
| Contraste mínimo >= 4.5:1 | `RNF-016` | `textSecondary` (`#526077`), `success` (`#15803D`) y `warning` (`#B45309`) sobre `#FFFFFF` / `#F5F7FB`. |
| Prevención de acciones accidentales | `RNF-017` | `ConfirmationDialog` obligatorio al apagar equipos marcados como `critical`. |
| Transparencia de simulación | `RNF-035`, `RN-009` | `SimulationNoticeBanner` visible en paneles principales y Configuración. |
| Áreas táctiles mínimas | Usabilidad móvil | Botones configurados con `minimumSize: Size(48, 48)` en `AppTheme`. |

---

## 2. Plantilla de evaluación con usuarios (fase final en celular)

> **Estado:** Lista para aplicar durante las pruebas con dispositivo Android físico.

| Tarea | ¿Completada sin ayuda? (Sí/No) | Tiempo (s) | Observaciones |
|---|---|---|---|
| 1. Identificar el estado general del hogar en Inicio | *Pendiente* | *Pendiente* | |
| 2. Localizar un dispositivo desconocido y marcarlo conocido | *Pendiente* | *Pendiente* | |
| 3. Revisar una alerta y leer su recomendación | *Pendiente* | *Pendiente* | |
| 4. Apagar un equipo desde Control confirmando la acción | *Pendiente* | *Pendiente* | |
| 5. Consultar un evento en Historial filtrando por categoría | *Pendiente* | *Pendiente* | |
