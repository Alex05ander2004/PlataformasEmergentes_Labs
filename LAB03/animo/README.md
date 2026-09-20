# Ánimo

Diario de estado de ánimo y ejercicios de respiración guiada. Implementación del
Laboratorio 03 de Plataformas Emergentes (UNSA).

Es una **PWA instalable** que además se empaqueta como **APK de Android** con
Capacitor. El mismo código React se sirve en el navegador y dentro del WebView
nativo: Capacitor no traduce el código, solo envuelve la aplicación web ya
compilada en un proyecto Android.

Todo el procesamiento y el almacenamiento ocurren en el dispositivo. No hay
cuentas, ni servidor propio, ni servicios de analítica de terceros.

## Puesta en marcha

```bash
npm install
npm run dev
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo en <http://localhost:5173> |
| `npm run build` | Compila a `dist/` y genera el service worker |
| `npm run preview` | Sirve `dist/` para probar la PWA con el service worker activo |
| `npm test` | Pruebas unitarias de la lógica de negocio |
| `npm run lint` | ESLint sobre todo el proyecto |
| `npm run icons` | Regenera los iconos PNG a partir de `public/favicon.svg` |
| `npm run contraste` | Verifica que todo par de color supere 4.5:1 en ambos temas |
| `npm run capturas` | Genera las capturas del informe en `docs/capturas/` |
| `npm run android:sync` | Compila y copia el resultado al proyecto Android |
| `npm run android:open` | Abre el proyecto en Android Studio |

Para generar el APK de depuración sin Android Studio:

```bash
cd android && ./gradlew assembleDebug
```

El archivo queda en `android/app/build/outputs/apk/debug/app-debug.apk`.
Requiere un JDK 17 o superior y el SDK de Android.

> `npm run capturas` necesita el servidor de desarrollo en marcha y **borra la
> base de datos local** para sembrar datos de ejemplo. No lo ejecutes sobre un
> perfil con registros propios.

## Arquitectura

```
src/
├── app/                 Composición: proveedores, tema, enrutado, armazón visual
├── entities/            Entidades de TypeORM (tablas SQLite)
├── repositories/        Acceso a datos sobre BaseSQLiteRepoService
├── features/            Un directorio por módulo del informe
│   ├── mood/            RF1–RF4   registro del ánimo
│   ├── stats/           RF5–RF8   historial, calendario, gráfico y resumen
│   ├── breathing/       RF9–RF11  respiración guiada
│   ├── reminder/        RF12      recordatorio diario
│   ├── security/        RF13–RF14 PIN y borrado total
│   ├── onboarding/      RF15      aviso inicial
│   └── settings/        pantalla de ajustes
├── packages/            Infraestructura de la plantilla: SQLite y registro de trazas
└── shared/              Componentes de interfaz, utilidades y contratos
```

La lógica de negocio vive en funciones puras (`stats.logic.ts`,
`reminder.logic.ts`, `pin.crypto.ts`, `date.utils.ts`) separadas de React y de
TypeORM, que son las que cubren las pruebas unitarias.

### Persistencia

`sql.js` (SQLite compilado a WebAssembly) con TypeORM por encima, volcado a
IndexedDB mediante localForage. Se usa el **mismo motor en web y en Android**.

La plantilla base traía una segunda rama con el driver `cordova` de TypeORM para
la plataforma nativa. Se retiró porque exige un plugin SQLite nativo que el
proyecto no instala: mantenerla significaba que el APK fallaría al arrancar.

Al iniciar, la aplicación pide almacenamiento persistente con
`navigator.storage.persist()`. Sin él, el navegador puede desalojar los datos
cuando necesita espacio.

### Funcionamiento sin conexión

`vite-plugin-pwa` genera un service worker con estrategia de precarga. Entran en
la caché el binario WebAssembly de sql.js y las fuentes, así que la aplicación
abre y guarda registros en modo avión. Las actualizaciones se **preguntan** antes
de recargar: una recarga silenciosa a mitad de un registro perdería lo escrito.

## Diseño de la interfaz

Paleta y tipografías salen de la guía UI/UX aplicada al perfil «aplicación de
salud mental»: azul de confianza como color primario, ámbar como acento,
**Lora** para títulos y **Raleway** para el cuerpo. Las fuentes van
autoalojadas (`@fontsource-variable`) para no hacer ninguna petición a Google
Fonts, que contradiría el requisito de cero terceros.

Decisiones de accesibilidad que conviene señalar:

- **El color nunca viaja solo.** Cada nivel de ánimo lleva color, rostro y
  etiqueta de texto (WCAG 1.4.1). Los rostros son SVG dibujados a mano, no
  emojis: un emoji cambia de aspecto en cada plataforma y su nombre accesible es
  impreciso.
- **La escala de ánimo tiene luminancia creciente**, de modo que el orden se
  percibe incluso en escala de grises o con daltonismo.
- Objetivos táctiles de 44 px como mínimo y separación entre ellos.
- Campos de formulario con `label`, ayuda y error enlazados por
  `aria-describedby`.
- El gráfico ofrece una **tabla de datos** equivalente.
- El contraste se verifica de forma automática con `npm run contraste`, que
  falla si algún par de colores baja de 4.5:1 en cualquiera de los dos temas.
- `prefers-reduced-motion` detiene la animación del círculo de respiración; la
  fase se sigue por el texto y la cuenta regresiva.
- Los diálogos usan el elemento `<dialog>` nativo, que aporta captura del foco,
  cierre con Escape y bloqueo del fondo sin reimplementarlos.

## Trazabilidad de requisitos

| RF | Dónde |
| --- | --- |
| RF1–RF3 Registrar, anotar, etiquetar | `features/mood/components/MoodForm.tsx` |
| RF4 Editar y eliminar | `features/mood/components/EntryEditor.tsx` |
| RF5 Calendario mensual | `features/stats/components/MoodCalendar.tsx` |
| RF6 Lista con filtro por fechas | `features/stats/HistoryScreen.tsx` |
| RF7 Gráfico semanal y mensual | `features/stats/components/MoodChart.tsx` |
| RF8 Resumen descriptivo | `features/stats/stats.logic.ts` |
| RF9–RF10 Ejercicio guiado y duración | `features/breathing/use-breathing-session.hook.ts` |
| RF11 Historial de sesiones | `features/breathing/BreatheScreen.tsx` |
| RF12 Recordatorio diario | `features/reminder/` |
| RF13 Bloqueo con PIN | `features/security/` |
| RF14 Borrar todos los datos | `features/settings/SettingsScreen.tsx` |
| RF15 Aviso inicial | `features/onboarding/DisclaimerScreen.tsx` |

| RNF | Cómo se cumple | Cómo verificarlo |
| --- | --- | --- |
| RNF1, RNF2 Sin terceros | Sin peticiones salientes; fuentes autoalojadas | Pestaña Red de las herramientas de desarrollo tras instalar |
| RNF3 PIN seguro | PBKDF2 con sal de 16 bytes y 310 000 iteraciones | Revisar IndexedDB: no aparece el PIN |
| RNF4 Registro rápido | Abrir, tocar un nivel y tocar «Guardar» | Recorrido cronometrado |
| RNF5 Sin conexión | Service worker con precarga | Modo avión con la aplicación instalada |
| RNF7, RNF8 Accesibilidad | Color, forma y texto en cada nivel | Contraste y simulación de daltonismo |
| RNF11 Persistencia | `navigator.storage.persist()` | Reiniciar el dispositivo y comprobar los datos |

## Limitaciones conocidas

Están documentadas dentro de la propia aplicación, no solo aquí.

- **El recordatorio no funciona con la aplicación cerrada.** Una PWA no puede
  programar notificaciones locales sin servidor: la API Notification Triggers
  fue abandonada y las notificaciones push exigen un servicio de envío. El aviso
  se muestra mientras la aplicación está abierta o al volver a abrirla.
- **El PIN no cifra la base de datos.** Impide el acceso casual a la interfaz,
  pero quien tenga acceso técnico al navegador podría leer IndexedDB con
  herramientas de desarrollo. Cifrar los registros con una clave derivada del
  PIN queda como mejora futura.
- **El paquete es grande**: unos 2 MB precargados, de los que el binario de
  sql.js ocupa 660 KB. Es el precio de usar SQLite en el navegador; una
  implementación directa sobre IndexedDB sería mucho más ligera.
- **Todos los registros se cargan en memoria.** Es razonable para un diario
  personal; con decenas de miles de filas habría que paginar.
- La aplicación no emite diagnósticos ni orientación psicológica, y no es un
  servicio de emergencia.
