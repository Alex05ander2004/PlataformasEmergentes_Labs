# Especificación de Requerimientos del Sistema HomeIT Care

**Proyecto:** Sistema Móvil IoT de Gestión, Monitoreo y Protección de la Infraestructura Tecnológica Doméstica (HomeIT) para Hogares de Bajos Recursos.

**Nombre corto:** HomeIT Care

**Integrantes:**
- Huisa Perez Willy Alexander
- Bernedo Kaseng Gabriel Alberto
- Ccahuana Larota Joshep Antony

---

# 1. Descripción general

## 1.1. Propósito

El presente documento establece los requerimientos funcionales y no funcionales del sistema HomeIT Care, una solución que integra una aplicación móvil desarrollada en Flutter con nodos IoT simulados mediante ESP32 en la plataforma Wokwi y un servicio de comunicación en la nube mediante Firebase Realtime Database.

El sistema tiene como propósito facilitar la gestión, supervisión y protección de la infraestructura tecnológica doméstica, permitiendo a los usuarios consultar el inventario de dispositivos conectados, identificar dispositivos desconocidos, supervisar variables energéticas y ambientales, controlar equipos virtuales y recibir alertas ante situaciones anormales.

La solución está orientada a hogares de bajos recursos y usuarios sin conocimientos técnicos especializados, por lo que prioriza una interfaz intuitiva, información comprensible y recomendaciones prácticas.

## 1.2. Alcance

El sistema comprenderá los siguientes componentes:

1. **Aplicación móvil HomeIT Care:** desarrollada en Flutter, permitirá visualizar información, administrar dispositivos, consultar alertas, controlar equipos y revisar registros históricos.
2. **Nodos IoT de monitoreo:** representados mediante microcontroladores ESP32 y componentes electrónicos virtuales en Wokwi.
3. **Gateway de red virtual:** módulo lógico encargado de generar y administrar información simulada sobre los dispositivos de una red doméstica.
4. **Servicio de comunicación y almacenamiento:** Firebase Realtime Database, encargado de intercambiar telemetría, comandos, eventos e información histórica.
5. **Motor de procesamiento y alertas:** conjunto de reglas que analizará los datos recibidos para identificar condiciones anormales y generar notificaciones.
6. **Mecanismo de evaluación:** conjunto de escenarios de prueba para comprobar la comunicación, el funcionamiento de las reglas, la respuesta de los actuadores virtuales y la usabilidad de la aplicación.

## 1.3. Consideraciones y restricciones

- El prototipo se desarrollará en un entorno completamente simulado mediante Wokwi.
- No se utilizarán ESP32, sensores, routers, relés ni otros dispositivos electrónicos físicos.
- La aplicación Flutter se ejecutará en un teléfono celular real.
- La computadora ejecutará las simulaciones de Wokwi y permitirá supervisar los componentes virtuales.
- La comunicación entre Wokwi y Flutter se realizará mediante un servicio externo, inicialmente Firebase Realtime Database.
- El Gateway de red será una implementación lógica que generará información simulada de dispositivos domésticos.
- Las direcciones IP, direcciones MAC, latencia, pérdida de paquetes y estados de conexión de la red doméstica serán datos generados por el simulador.
- Las mediciones de voltaje, corriente, potencia, consumo energético y temperatura se obtendrán de sensores virtuales o valores calculados a partir de entradas simuladas.
- El sistema no realizará escaneo de redes domésticas reales ni mediciones eléctricas físicas.
- El sistema no reemplazará las funciones de seguridad del router ni garantizará la protección de una red doméstica real.
- Las funcionalidades de respaldo de archivos familiares no forman parte del alcance de la primera versión.

# 2. Actores del sistema

| Actor | Descripción |
|---|---|
| Usuario doméstico | Persona que utiliza HomeIT Care para consultar y gestionar la infraestructura tecnológica de su hogar. |
| Administrador del hogar | Usuario responsable de registrar dispositivos, gestionar su clasificación y controlar los equipos virtuales. |
| Aplicación Flutter | Interfaz móvil mediante la cual se consultan datos y se envían comandos. |
| Nodo IoT energético | ESP32 virtual encargado de procesar variables eléctricas simuladas y controlar actuadores virtuales. |
| Nodo IoT ambiental | ESP32 virtual encargado de obtener y transmitir información de temperatura y humedad. |
| Gateway HomeIT | Módulo lógico que genera y administra información simulada de dispositivos de red. |
| Firebase | Servicio externo encargado de almacenar y sincronizar la información del sistema. |

# 3. Requerimientos funcionales del sistema

## 3.1. Módulo de gestión de dispositivos de red

**RF-001. Registro de dispositivos:** El sistema deberá permitir registrar dispositivos pertenecientes a la infraestructura tecnológica doméstica, almacenando como mínimo su nombre, dirección IP, dirección MAC, categoría y estado de reconocimiento.

**RF-002. Generación de dispositivos simulados:** El Gateway HomeIT deberá generar registros de dispositivos domésticos simulados, incluyendo computadoras, celulares, televisores inteligentes y otros equipos tecnológicos.

**RF-003. Actualización del inventario:** El sistema deberá actualizar el inventario de dispositivos cuando se genere un nuevo evento de aparición, desaparición o modificación de un dispositivo simulado.

**RF-004. Identificación de dispositivos desconocidos:** El sistema deberá comparar los identificadores de los dispositivos detectados con el inventario registrado y generar un evento cuando encuentre un dispositivo que no haya sido reconocido previamente.

**RF-005. Clasificación de dispositivos:** El usuario deberá poder clasificar los dispositivos registrados como conocidos o desconocidos.

**RF-006. Consulta de dispositivos:** La aplicación deberá mostrar el inventario de dispositivos, incluyendo nombre, dirección IP, dirección MAC, categoría y estado de reconocimiento.

**RF-007. Actualización del estado:** El sistema deberá reflejar los cambios de estado de los dispositivos en la aplicación móvil cuando reciba información actualizada desde el Gateway virtual.

**RF-008. Registro de eventos de red:** El sistema deberá almacenar eventos relacionados con la aparición, desaparición y clasificación de dispositivos.

## 3.2. Módulo de monitoreo de red

**RF-009. Generación de métricas de red:** El Gateway HomeIT deberá generar valores simulados de latencia, pérdida de paquetes y calidad de conexión.

**RF-010. Actualización de métricas:** El sistema deberá transmitir periódicamente las métricas simuladas de red hacia Firebase.

**RF-011. Visualización de calidad de red:** La aplicación deberá presentar el estado general de la conexión mediante indicadores comprensibles para el usuario.

**RF-012. Detección de degradación:** El sistema deberá identificar condiciones de degradación cuando las métricas simuladas superen los umbrales configurados.

**RF-013. Registro de métricas:** El sistema deberá almacenar registros históricos de las métricas de red para permitir su consulta y comparación.

**RF-014. Recomendaciones de conectividad:** Cuando se detecte una degradación de la conexión, el sistema deberá mostrar recomendaciones relacionadas con la revisión o el reinicio del router.

## 3.3. Módulo de monitoreo energético

**RF-015. Lectura de voltaje simulado:** El nodo IoT energético deberá obtener valores de voltaje a partir de las entradas analógicas configuradas en Wokwi.

**RF-016. Lectura de corriente simulada:** El nodo IoT energético deberá obtener valores de corriente mediante entradas analógicas virtuales.

**RF-017. Cálculo de potencia:** El sistema deberá calcular la potencia eléctrica estimada de cada equipo mediante los valores de voltaje y corriente disponibles.

**RF-018. Cálculo de consumo energético:** El sistema deberá estimar el consumo energético acumulado de los equipos, considerando la potencia calculada y el tiempo de funcionamiento.

**RF-019. Identificación de equipos:** El sistema deberá asociar las mediciones energéticas con los equipos domésticos virtuales registrados, tales como router, computadora, televisor y refrigeradora.

**RF-020. Transmisión de mediciones:** El nodo energético deberá enviar periódicamente los valores de voltaje, corriente, potencia y consumo energético hacia Firebase.

**RF-021. Visualización energética:** La aplicación deberá mostrar las mediciones individuales de cada equipo y un resumen del consumo energético doméstico simulado.

**RF-022. Detección de consumo anormal:** El sistema deberá comparar los valores de potencia y consumo con los umbrales establecidos para identificar posibles condiciones anormales.

**RF-023. Generación de alertas energéticas:** Cuando se detecte un consumo superior al umbral configurado, el sistema deberá generar un evento de alerta y comunicarlo a la aplicación móvil.

## 3.4. Módulo de control de equipos

**RF-024. Control remoto de equipos:** La aplicación deberá permitir solicitar el encendido y apagado de los equipos domésticos virtuales disponibles.

**RF-025. Transmisión de comandos:** La aplicación deberá registrar los comandos de control en Firebase para que el nodo IoT correspondiente pueda recibirlos.

**RF-026. Ejecución de comandos:** El nodo IoT deberá procesar los comandos recibidos y modificar el estado de los relés virtuales correspondientes.

**RF-027. Confirmación de ejecución:** El nodo IoT deberá actualizar el estado del equipo después de ejecutar un comando, permitiendo que la aplicación compruebe si la operación fue realizada.

**RF-028. Visualización de estado:** La aplicación deberá mostrar el estado actual de cada equipo virtual, diferenciando entre encendido, apagado y estado desconocido.

**RF-029. Registro de operaciones:** El sistema deberá almacenar el historial de comandos ejecutados, incluyendo el equipo afectado, la operación solicitada, la fecha y el resultado.

## 3.5. Módulo de monitoreo ambiental

**RF-030. Lectura de temperatura:** El nodo ambiental deberá obtener la temperatura mediante el sensor virtual DHT22 configurado en Wokwi.

**RF-031. Lectura de humedad:** El nodo ambiental deberá obtener la humedad relativa mediante el sensor virtual DHT22.

**RF-032. Transmisión ambiental:** El nodo ambiental deberá enviar periódicamente las mediciones de temperatura y humedad hacia Firebase.

**RF-033. Visualización ambiental:** La aplicación deberá mostrar los valores actuales de temperatura y humedad.

**RF-034. Detección de condiciones ambientales anormales:** El sistema deberá comparar las mediciones ambientales con los límites configurados e identificar condiciones que requieran atención.

**RF-035. Alertas ambientales:** El sistema deberá generar alertas cuando la temperatura o humedad alcancen condiciones consideradas anormales según las reglas establecidas.

## 3.6. Módulo de detección de interrupciones eléctricas

**RF-036. Simulación de interrupciones eléctricas:** El nodo energético deberá permitir representar una interrupción del suministro eléctrico mediante un evento generado desde los controles virtuales de Wokwi.

**RF-037. Detección de interrupción:** El sistema deberá identificar el cambio de estado asociado a la interrupción simulada.

**RF-038. Notificación de interrupción:** La aplicación deberá informar al usuario cuando se detecte una interrupción eléctrica simulada.

**RF-039. Registro de recuperación:** El sistema deberá registrar el restablecimiento del suministro simulado y actualizar el estado de los equipos afectados.

## 3.7. Módulo de alertas y recomendaciones

**RF-040. Generación centralizada de alertas:** El sistema deberá generar alertas a partir de eventos relacionados con dispositivos desconocidos, degradación de red, consumo energético anormal, condiciones ambientales e interrupciones eléctricas.

**RF-041. Clasificación de alertas:** El sistema deberá clasificar las alertas según su nivel de prioridad, utilizando como mínimo las categorías informativa, advertencia y crítica.

**RF-042. Visualización de alertas:** La aplicación deberá mostrar las alertas recibidas, incluyendo descripción, categoría, fecha, origen y recomendación asociada.

**RF-043. Consulta del historial:** El usuario deberá poder consultar las alertas generadas anteriormente.

**RF-044. Reconocimiento de alertas:** La aplicación deberá permitir marcar las alertas como revisadas o atendidas.

**RF-045. Recomendaciones automáticas:** El sistema deberá asociar recomendaciones predefinidas con las condiciones detectadas.

**RF-046. Actualización de alertas:** La aplicación deberá actualizar la información de las alertas cuando se generen nuevos eventos o cambie su estado.

## 3.8. Módulo de almacenamiento e historial

**RF-047. Almacenamiento de telemetría:** Firebase deberá almacenar los datos transmitidos por los nodos IoT y el Gateway virtual.

**RF-048. Almacenamiento de dispositivos:** El sistema deberá conservar los registros del inventario de dispositivos domésticos simulados.

**RF-049. Almacenamiento de alertas:** El sistema deberá conservar las alertas generadas y sus respectivos estados.

**RF-050. Almacenamiento de comandos:** El sistema deberá conservar los comandos de control enviados y sus resultados.

**RF-051. Consulta histórica:** La aplicación deberá permitir consultar información histórica de las mediciones, eventos y operaciones registradas.

**RF-052. Filtrado de registros:** La aplicación deberá permitir filtrar los registros históricos por categoría y periodo de tiempo.

## 3.9. Módulo de comunicación IoT

**RF-053. Conexión a Internet:** Los nodos ESP32 virtuales deberán conectarse a Internet mediante la red Wi-Fi virtual proporcionada por Wokwi.

**RF-054. Comunicación con Firebase:** Los nodos deberán transmitir sus datos hacia Firebase mediante solicitudes compatibles con el servicio.

**RF-055. Recepción de comandos:** Los nodos deberán consultar o recibir los comandos almacenados en Firebase mediante conexiones iniciadas desde los propios nodos.

**RF-056. Sincronización con Flutter:** La aplicación deberá recibir las actualizaciones de Firebase y reflejar los cambios correspondientes en su interfaz.

**RF-057. Estado de conectividad:** El sistema deberá identificar y comunicar los estados de conexión de los nodos y del servicio de comunicación.

**RF-058. Recuperación de comunicación:** Los nodos deberán intentar restablecer la comunicación con Firebase cuando se detecte una interrupción temporal de conectividad.

**RF-059. Gestión de errores:** El sistema deberá registrar los errores de comunicación y evitar que una falla temporal genere información incorrecta sobre el estado de los equipos.

# 4. Requerimientos funcionales específicos de la aplicación Flutter

Los siguientes requerimientos detallan las responsabilidades de la aplicación móvil, diferenciándolas de las funciones ejecutadas por los nodos IoT y el Gateway virtual.

## 4.1. Interfaz y navegación

**RFF-001. Panel principal:** La aplicación deberá presentar un dashboard con un resumen del estado de la infraestructura tecnológica doméstica, incluyendo conectividad, dispositivos, energía y alertas.

**RFF-002. Navegación:** La aplicación deberá proporcionar una navegación sencilla entre los módulos principales de dispositivos, red, energía, ambiente, alertas e historial.

**RFF-003. Actualización de información:** La aplicación deberá actualizar los datos mostrados cuando reciba cambios desde Firebase.

**RFF-004. Indicadores de estado:** La aplicación deberá utilizar indicadores visuales y textos para representar los estados normales, de advertencia, críticos y desconectados.

**RFF-005. Lenguaje comprensible:** La aplicación deberá presentar los datos y mensajes en español, evitando términos técnicos innecesarios o acompañándolos de explicaciones sencillas.

## 4.2. Gestión de dispositivos

**RFF-006. Listado de dispositivos:** La aplicación deberá mostrar los dispositivos registrados y detectados por el Gateway virtual.

**RFF-007. Detalle del dispositivo:** La aplicación deberá permitir consultar la información individual de cada dispositivo.

**RFF-008. Clasificación manual:** El usuario deberá poder modificar la clasificación de un dispositivo entre conocido y desconocido.

**RFF-009. Registro de dispositivos:** La aplicación deberá permitir incorporar dispositivos al inventario mediante el registro de su información.

**RFF-010. Indicador de nuevos dispositivos:** La aplicación deberá destacar los dispositivos que hayan aparecido recientemente y todavía no hayan sido reconocidos.

## 4.3. Monitoreo de red

**RFF-011. Panel de conectividad:** La aplicación deberá mostrar los indicadores simulados de latencia, pérdida de paquetes y calidad de conexión.

**RFF-012. Estado de red:** La aplicación deberá presentar un estado general de la red utilizando categorías comprensibles, como buena, regular, deficiente o desconectada.

**RFF-013. Historial de conectividad:** La aplicación deberá mostrar la evolución histórica de las métricas simuladas de red.

**RFF-014. Recomendaciones de red:** La aplicación deberá mostrar sugerencias relacionadas con las condiciones de conectividad detectadas.

## 4.4. Monitoreo energético

**RFF-015. Panel energético:** La aplicación deberá mostrar el consumo energético simulado de los equipos registrados.

**RFF-016. Detalle energético:** La aplicación deberá permitir consultar el voltaje, corriente, potencia y consumo acumulado de cada equipo.

**RFF-017. Comparación de consumo:** La aplicación deberá permitir comparar los valores de consumo energético entre los diferentes equipos virtuales.

**RFF-018. Indicadores de anomalías:** La aplicación deberá destacar los equipos que superen los umbrales de consumo configurados.

**RFF-019. Visualización gráfica:** La aplicación deberá representar las mediciones históricas mediante gráficos de evolución del consumo.

## 4.5. Control remoto

**RFF-020. Acciones de control:** La aplicación deberá proporcionar controles para solicitar el encendido y apagado de los equipos virtuales.

**RFF-021. Confirmación de operación:** La aplicación deberá informar si el comando enviado fue ejecutado, rechazado o permanece pendiente.

**RFF-022. Estado del equipo:** La aplicación deberá mostrar el estado confirmado del equipo, diferenciándolo del estado solicitado por el usuario.

**RFF-023. Prevención de operaciones duplicadas:** La aplicación deberá evitar el envío repetitivo de comandos mientras exista una operación equivalente pendiente de confirmación.

## 4.6. Alertas y notificaciones

**RFF-024. Centro de alertas:** La aplicación deberá disponer de una sección donde se presenten las alertas generadas por el sistema.

**RFF-025. Detalle de alerta:** El usuario deberá poder consultar el origen, descripción, prioridad, fecha y recomendación de cada alerta.

**RFF-026. Reconocimiento de alertas:** La aplicación deberá permitir marcar las alertas como revisadas o atendidas.

**RFF-027. Indicador de alertas pendientes:** La aplicación deberá mostrar un indicador de la cantidad de alertas que todavía no han sido revisadas.

**RFF-028. Notificaciones al usuario:** La aplicación deberá presentar notificaciones cuando se reciban eventos de prioridad alta o crítica, siempre que el dispositivo y los permisos de notificación lo permitan.

## 4.7. Historial y configuración

**RFF-029. Historial de actividad:** La aplicación deberá presentar los eventos, alertas y operaciones realizadas en el sistema.

**RFF-030. Filtros históricos:** La aplicación deberá permitir filtrar los registros por tipo de evento y rango de fechas.

**RFF-031. Configuración de umbrales:** La aplicación deberá permitir consultar y modificar los límites utilizados para identificar condiciones anormales, de acuerdo con los permisos del usuario.

**RFF-032. Preferencias de visualización:** La aplicación deberá permitir configurar preferencias básicas de presentación, cuando estas se encuentren disponibles.

**RFF-033. Información de conexión:** La aplicación deberá mostrar el estado de comunicación con Firebase y la última actualización de los datos recibidos.

# 5. Requerimientos no funcionales del sistema

## 5.1. Rendimiento

**RNF-001. Tiempo de actualización:** El sistema deberá actualizar la información de telemetría en la aplicación dentro de un intervalo objetivo de cinco segundos en condiciones normales de conectividad.

**RNF-002. Tiempo de notificación:** El sistema deberá procurar que las alertas generadas lleguen a la aplicación en un tiempo máximo objetivo de cinco segundos, bajo condiciones normales de conectividad.

**RNF-003. Procesamiento de sensores:** Los nodos IoT deberán procesar las lecturas virtuales y generar los datos correspondientes sin bloquear la ejecución de otras tareas.

**RNF-004. Navegación:** La aplicación deberá permitir cambiar entre sus módulos sin interrupciones prolongadas ni bloqueos de la interfaz.

**RNF-005. Consultas históricas:** Las consultas de registros deberán presentar resultados dentro de un tiempo objetivo de tres segundos para volúmenes de prueba controlados.

## 5.2. Seguridad

**RNF-006. Protección de comunicaciones:** Las comunicaciones con Firebase deberán utilizar conexiones cifradas mediante HTTPS cuando corresponda.

**RNF-007. Protección de credenciales:** La aplicación y los nodos no deberán almacenar ni publicar credenciales sensibles directamente en repositorios públicos.

**RNF-008. Control de acceso:** Firebase deberá contar con reglas de seguridad que restrinjan la lectura y modificación de información según las operaciones autorizadas.

**RNF-009. Validación de datos:** La aplicación y los nodos deberán validar los datos recibidos antes de utilizarlos o almacenarlos.

**RNF-010. Protección de comandos:** Los comandos de control deberán incluir la identificación del equipo de destino, la operación solicitada y un mecanismo para evitar la ejecución de instrucciones inválidas o repetidas.

**RNF-011. Protección de información personal:** El sistema deberá utilizar exclusivamente datos ficticios durante las pruebas y evitar almacenar información personal innecesaria.

## 5.3. Usabilidad y accesibilidad

**RNF-012. Facilidad de uso:** La aplicación deberá permitir que usuarios sin conocimientos técnicos puedan identificar el estado general del hogar y consultar sus alertas.

**RNF-013. Idioma:** La interfaz deberá estar disponible en español.

**RNF-014. Consistencia visual:** La aplicación deberá mantener criterios uniformes de navegación, colores, iconografía y presentación de información.

**RNF-015. Comprensión de alertas:** Las alertas deberán explicar qué ocurrió, qué equipo está involucrado y qué acción se recomienda.

**RNF-016. Accesibilidad visual:** La aplicación deberá utilizar tamaños de texto legibles, contraste suficiente y elementos visuales que no dependan exclusivamente del color para transmitir información.

**RNF-017. Prevención de errores:** Las operaciones que puedan modificar el estado de los equipos deberán contar con controles que reduzcan las acciones accidentales.

## 5.4. Disponibilidad y tolerancia a fallos

**RNF-018. Gestión de desconexiones:** La aplicación deberá informar cuando no pueda obtener información actualizada desde Firebase.

**RNF-019. Integridad de estados:** Ante una interrupción de comunicación, la aplicación no deberá presentar como actual un dato cuyo estado de actualización se desconozca.

**RNF-020. Recuperación de conexión:** Los nodos deberán implementar mecanismos de reconexión cuando se interrumpa temporalmente la comunicación.

**RNF-021. Persistencia de información:** Los datos históricos almacenados en Firebase deberán mantenerse disponibles para consultas posteriores, según las condiciones del servicio.

**RNF-022. Operación independiente:** Los nodos deberán conservar sus reglas locales de procesamiento y protección frente a errores de comunicación, sin depender de que Flutter permanezca conectado.

## 5.5. Mantenibilidad y escalabilidad

**RNF-023. Modularidad:** El software deberá organizarse en módulos independientes para monitoreo de red, energía, ambiente, dispositivos, alertas y comunicación.

**RNF-024. Reutilización:** Las funciones de comunicación, validación, procesamiento y visualización deberán implementarse de forma reutilizable cuando sea posible.

**RNF-025. Facilidad de mantenimiento:** El código deberá utilizar nombres descriptivos, estructuras organizadas y comentarios en las secciones cuya lógica requiera explicación.

**RNF-026. Escalabilidad lógica:** La arquitectura deberá permitir incorporar nuevos dispositivos domésticos y categorías de sensores sin rediseñar completamente el sistema.

**RNF-027. Separación de responsabilidades:** La aplicación Flutter, los nodos ESP32 y el Gateway virtual deberán mantener responsabilidades diferenciadas.

## 5.6. Compatibilidad

**RNF-028. Compatibilidad móvil:** La aplicación deberá funcionar en dispositivos Android compatibles con la versión de Flutter y sus dependencias utilizadas durante el desarrollo.

**RNF-029. Compatibilidad de comunicación:** La aplicación y los nodos deberán utilizar estructuras de datos compatibles para intercambiar telemetría, comandos y eventos mediante Firebase.

**RNF-030. Compatibilidad de simulación:** Los componentes electrónicos virtuales deberán ejecutarse en la plataforma Wokwi y utilizar bibliotecas compatibles con el entorno de simulación.

**RNF-031. Independencia de hardware físico:** El prototipo deberá poder demostrarse sin depender de sensores, microcontroladores ni actuadores electrónicos reales.

## 5.7. Calidad y evaluación

**RNF-032. Trazabilidad:** Los eventos, alertas y comandos deberán contar con identificadores y marcas de tiempo que permitan reconstruir su secuencia.

**RNF-033. Consistencia de datos:** Los valores transmitidos deberán conservar su tipo, unidad de medida y asociación con el dispositivo de origen.

**RNF-034. Evaluabilidad:** El sistema deberá permitir ejecutar escenarios controlados para comprobar sus funciones y medir los resultados obtenidos.

**RNF-035. Transparencia de simulación:** La interfaz y la documentación deberán diferenciar los datos simulados de las mediciones físicas reales.

**RNF-036. Reproducibilidad:** Los escenarios de prueba deberán poder ejecutarse nuevamente bajo condiciones iniciales equivalentes para comparar resultados.

# 6. Reglas de negocio

**RN-001. Reconocimiento de dispositivos:** Un dispositivo se considerará conocido cuando haya sido registrado o autorizado por el usuario. Los dispositivos sin reconocimiento deberán identificarse como desconocidos.

**RN-002. Identificación de dispositivos:** La identificación de dispositivos simulados deberá utilizar una combinación de dirección MAC e identificador interno para evitar confusiones entre registros.

**RN-003. Clasificación de alertas:** Las alertas deberán asignarse según la gravedad de la condición detectada y los umbrales establecidos.

**RN-004. Consumo energético:** La potencia estimada se calculará utilizando los valores simulados de voltaje y corriente. El consumo acumulado se expresará en kilovatios-hora (kWh).

**RN-005. Control de equipos:** Una orden de encendido o apagado no se considerará ejecutada hasta recibir la confirmación del nodo correspondiente.

**RN-006. Estado de conexión:** Cuando un nodo no transmita información dentro del intervalo de supervisión establecido, su estado deberá mostrarse como desconectado o sin información actualizada.

**RN-007. Recomendaciones:** Cada alerta deberá asociarse con una recomendación predefinida según el tipo de evento.

**RN-008. Historial:** Los eventos y comandos deberán conservar sus fechas, identificadores y estados para permitir su consulta posterior.

**RN-009. Datos simulados:** Ningún valor generado por Wokwi deberá presentarse como una medición física real.

**RN-010. Protección local:** La ejecución de las reglas básicas de los nodos no deberá depender exclusivamente de la disponibilidad de Firebase o de la aplicación Flutter.

# 7. Criterios generales de aceptación

El prototipo HomeIT Care se considerará funcionalmente implementado cuando se verifiquen las siguientes condiciones:

1. Los dos nodos ESP32 virtuales puedan ejecutarse en Wokwi y transmitir información hacia Firebase.
2. El Gateway virtual pueda generar dispositivos domésticos simulados y detectar aquellos que no se encuentren en el inventario autorizado.
3. La aplicación Flutter pueda consultar y visualizar el inventario de dispositivos y las métricas simuladas de red.
4. El nodo energético pueda transmitir valores simulados de voltaje, corriente, potencia y consumo acumulado.
5. El nodo ambiental pueda transmitir valores de temperatura y humedad.
6. La aplicación pueda enviar comandos de encendido y apagado y recibir confirmaciones de los relés virtuales.
7. El sistema pueda generar, almacenar y mostrar alertas relacionadas con los eventos definidos.
8. La aplicación pueda consultar el historial de mediciones, alertas y operaciones.
9. El sistema pueda identificar interrupciones de comunicación y mostrar los estados correspondientes.
10. Los usuarios puedan utilizar los módulos principales de la aplicación sin requerir conocimientos técnicos especializados.
11. Los escenarios de prueba permitan obtener resultados reproducibles sobre detección de eventos, tiempo de notificación y ejecución de comandos.
12. La demostración completa pueda realizarse utilizando únicamente Wokwi, una computadora, un celular y los servicios de software necesarios.

# 8. Fuera del alcance de la primera versión

Para evitar ampliar excesivamente el proyecto, se excluyen expresamente las siguientes funcionalidades:

- Descubrimiento real de dispositivos conectados a un router doméstico.
- Escaneo real de direcciones IP y MAC en una red LAN.
- Medición real de latencia y pérdida de paquetes de una red doméstica.
- Medición física de voltaje, corriente y consumo eléctrico.
- Control de electrodomésticos físicos mediante relés.
- Detección física de apagones o variaciones del suministro eléctrico.
- Protección efectiva contra ataques informáticos o bloqueo de intrusos en una red Wi-Fi.
- Modificación automática de contraseñas o configuraciones del router.
- Copias de seguridad reales de documentos y archivos familiares.
- Integración con proveedores de Internet.
- Implementación y validación en viviendas reales.

Estas funcionalidades podrán considerarse para una futura versión física del sistema, pero no forman parte de los resultados que se pretenden demostrar mediante el prototipo simulado.

---

**Fin del documento.**