# Intimate — Mejoras propuestas

Estado: **borrador para desarrollar**. Redactado el 2026-10-26 a partir de las anotaciones del producto. Nada de lo que sigue está construido.

Este documento convierte cinco ideas sueltas en propuestas con alcance, reglas, datos, pantallas y criterios de aceptación, para poder estimarlas y convertirlas en tareas. Donde la idea original era ambigua, está marcado como **Supuesto**; donde hay una decisión que el equipo debe tomar, está en **Decisiones abiertas**.

## Las cinco ideas, de un vistazo

| # | Idea original | Nombre en este documento | Esfuerzo | Depende de |
|---|---|---|---|---|
| 1 | Versículo del día | Versículo del día | S | Contenido editorial |
| 2 | Ayuda cuando no entiendes un versículo (pago), tipo ChatGPT | Asistente bíblico con IA | XL | Suscripciones, guardrails, presupuesto de IA |
| 3 | Recomendar libros o películas cristianas | Biblioteca recomendada | M | Catálogo editorial |
| 4 | Notas compartidas como tablero en línea | Tablero compartido | L | Decisión de tiempo real |
| 5 | Una parte de recordatorios | Recordatorios y avisos | L | Un programador de tareas (scheduler) |

Esfuerzo orientativo: **S** = días, **M** = 1–2 semanas, **L** = 2–4 semanas, **XL** = más de un mes. Son tallas para ordenar, no compromisos.

### Orden sugerido

1. **Versículo del día.** Es pequeño, se ve a diario y da un motivo para abrir la app. No requiere infraestructura nueva.
2. **Recordatorios y avisos.** Es la pieza que más desbloquea: sin un programador de tareas no hay recordatorios de devocional, ni racha en riesgo, ni aviso de aniversario, ni versículo del día por notificación. Conviene resolverla una sola vez y bien.
3. **Tablero compartido.** Refuerza lo que hace distinta a la app: el espacio de a dos.
4. **Biblioteca recomendada.** Es sobre todo trabajo editorial; el código es sencillo.
5. **Asistente bíblico con IA.** Es lo de mayor valor y también lo de mayor riesgo y costo. Va al final porque exige cobrar, y hoy el alcance dice "gratis, sin pasarela de pagos".

### Dos choques con decisiones ya tomadas

- **"(pago)" contradice "Gratis en el MVP; sin Stripe".** Cobrar el asistente reabre esa decisión. Las opciones están en la sección 2.
- **La IA ya estaba en fase 2** en `intimate.md` (módulo 5, "Acompañamiento con IA"), con reglas de seguridad detalladas. Esta propuesta es una *porción acotada* de ese módulo (entender un versículo), no un reemplazo.

### Reglas que valen para las cinco

- **Privacidad.** El panel de administración nunca muestra contenido escrito por usuarios; la bandeja de soporte es la única excepción. Todo lo nuevo que guarde texto de las personas (notas del tablero, recordatorios, conversaciones con la IA) queda fuera del panel y solo aporta números agregados.
- **Proveedores externos.** Lo que viaja por correo, push, SMS o WhatsApp no lleva contenido íntimo: avisos genéricos y un enlace a la app.
- **Zona horaria.** Todo lo que dependa de "hoy" o de "a tal hora" se calcula en la zona de cada persona, como hoy con las rachas.
- **Pareja como unidad.** Lo compartido se archiva al desvincularse y cada quien conserva copia de lo que escribió.
- **Público interdenominacional evangélico.** Todo contenido editorial (versículos, libros, películas, respuestas de la IA) evita posturas doctrinales particulares y pasa por revisión teológica.
- **Mayores de 18.** Sigue vigente.

---

## 1. Versículo del día

### Objetivo
Que cada día haya un motivo ligero y sin fricción para abrir la app: un versículo, una pregunta corta para pensar y un paso siguiente (guardar, orar, compartir con la pareja).

### Por qué encaja
Hoy existe la "promesa del día", pero sale del banco personal de cada quien y queda vacía hasta que la persona guarde su primera promesa. El versículo del día es contenido que la app pone, así que funciona desde el primer día, y es el mismo para los dos: da algo de qué hablar.

### Alcance
- Una tarjeta en **Inicio** con el versículo del día, su cita y una pregunta de reflexión de una línea.
- **El mismo versículo para los dos miembros de la pareja** el mismo día.
- Acciones: **Guardar como promesa** (reusa el banco de promesas), **Orar con este versículo** (abre un devocional personal con la cita y el texto ya cargados) y **Compartir con mi pareja** (enviar como palabra de afirmación).
- Historial: ver los versículos de los últimos días.
- Aviso opcional por la mañana (depende de la sección 5).

### Fuera de alcance (primera versión)
- Imagen para compartir en redes.
- Versículos personalizados por tema o por etapa.
- Elegir el versículo del día de la pareja entre los dos.

### Cómo se elige
**Supuesto:** una lista editorial curada, no un algoritmo. Se guarda en el repositorio (`src/content/versiculos.ts`) como el resto del contenido semilla: 365 entradas con `cita`, `texto` y `pregunta`, más una `etiqueta` temática opcional.

- El de cada día sale de la fecha local: `indice = diaDelAnio(fechaLocal(zona)) % total`. Es determinista, no necesita tabla ni tarea programada y es igual para la pareja mientras compartan día.
- **El texto va en la propia semilla** y no se pide a la API de la Biblia en cada visita. Así la tarjeta no depende de un servicio externo y no hay latencia. El texto se verifica una vez al armar la lista.
- Para la reflexión de una línea: **evitar preguntas que presupongan una respuesta emocional** ("¿cómo te hace sentir...?") y preferir preguntas de observación ("¿qué te dice este versículo sobre Dios?").

### Datos
- Sin tablas para el versículo en sí.
- `verse_reactions` (opcional, fase siguiente): `user_id`, `fecha`, `accion` (guardó, oró, compartió) para medir uso. Solo agregados en el panel.

### Pantallas
- **Inicio:** tarjeta arriba o debajo del devocional de hoy.
- **Historial:** lista corta, accesible desde la tarjeta.

### Decisiones abiertas
1. **Traducción.** Hoy la app trae Reina-Valera 1909 (dominio público), con lenguaje arcaico. Un versículo del día es lo primero que alguien lee; el lenguaje antiguo pesa más aquí que en un devocional. Opciones: seguir con RV1909, buscar otra traducción de dominio público con español más actual, o licenciar una. *Por verificar:* el estado legal de cada traducción antes de elegir.
2. **Quién revisa la lista.** Una persona con formación teológica, y que no sea de una sola tradición.
3. **¿Se repite al cumplir el año?** Lo simple: sí. Alternativa: lista de 730 para que no se repita en dos años.

### Criterios de aceptación
- [ ] Dos personas vinculadas ven el mismo versículo el mismo día, aunque estén en zonas distintas **mientras compartan fecha local**; si la fecha local difiere, cada quien ve el de su día.
- [ ] A las 23:59 y a las 00:01 locales el versículo cambia al del día siguiente, sin recargar la app instalada como PWA (se revalida al abrir).
- [ ] La tarjeta aparece sin conexión a la API bíblica.
- [ ] "Guardar como promesa" crea una promesa con la cita y el texto, y no duplica si se pulsa dos veces.
- [ ] "Orar con este versículo" abre un devocional personal con la cita y el texto precargados.
- [ ] Lector de pantalla: la tarjeta es un `blockquote` con su `cite`, y las acciones tienen nombre.

---

## 2. Asistente bíblico con IA (de pago)

### Objetivo
Que alguien que no entiende un versículo pueda preguntar y recibir una explicación clara, fiel al texto y a su contexto, sin salir de la app.

### Por qué encaja
Es el momento en que una persona se atasca: lee, no entiende y cierra. Un asistente en ese punto convierte la frustración en comprensión y mantiene el hábito.

### Relación con el documento de producto
`intimate.md` ya define el módulo 5, "Acompañamiento con IA": un chat para inquietudes personales y de la relación, con detección de crisis, conversaciones borrables y límite diario. Esta propuesta toma **solo el caso "explícame este pasaje"** como primera entrega, que es más acotado y más fácil de proteger que un chat abierto sobre la relación.

### Alcance (primera entrega)
- Botón **"No entiendo este pasaje"** dentro del devocional, de una promesa y del versículo del día. Abre el asistente ya con la cita cargada.
- Respuesta en streaming con: qué dice el texto, contexto (quién, a quién, cuándo), un par de ideas de aplicación y **una pregunta de reflexión**. Cálida y breve.
- **Seguimiento:** unas pocas preguntas de continuación en la misma conversación.
- Acciones rápidas: **guardar como promesa**, **convertir en petición de oración**, **copiar a mi devocional**.
- Conversaciones guardadas, **borrables por la persona en cualquier momento**.
- Límite diario de mensajes, con un mensaje claro al llegar al tope.

### Fuera de alcance (primera entrega)
- Que la IA lea las notas o el contenido de la persona. (En el documento es una opción posterior con consentimiento explícito.)
- Consejería de pareja o personal abierta.
- "Guía para conversaciones difíciles" (fase 2 del documento).
- Voz.

### Reglas de comportamiento
Heredadas del documento y mantenidas:
- Nunca se presenta como Dios ni como pastor. **No reemplaza** la Biblia, la iglesia ni la consejería.
- Tono interdenominacional: cuando un pasaje tiene lecturas distintas entre tradiciones, lo dice en vez de elegir una.
- **Detección de crisis** (autolesión, abuso, violencia): pausa la conversación normal y muestra recursos de ayuda y la sugerencia de buscar a su iglesia o a un profesional. Nunca orienta a "aguantar".
- No da consejo médico, legal ni financiero.

### Fidelidad: que no invente versículos
El riesgo más serio de un asistente bíblico es citar un versículo que no existe o atribuirle un texto equivocado.

- **El texto del pasaje que se discute lo pone la app, no el modelo.** Se toma de la caché de capítulos de la propia app y se entrega como contexto.
- **Toda cita que aparezca en la respuesta se valida** con el intérprete de referencias que ya existe (`interpretarReferencia`) contra la caché. Si no resuelve a libro, capítulo y versículos reales, se retira o se marca como no verificada.
- El texto citado se muestra **desde la caché**, no como lo escribió el modelo.

### Cobro
Esto reabre una decisión cerrada ("Gratis en el MVP; sin Stripe"). El documento de producto prevé **una suscripción por persona que cubre a los dos**.

Opciones, en orden de menos a más trabajo:
1. **Acceso por invitación** (beta cerrada): sin cobro, con cupo por usuario. Sirve para medir costo y calidad antes de decidir precio.
2. **Cuota gratuita pequeña** (p. ej. unas pocas consultas al día) y suscripción para más. Permite probar sin pagar.
3. **Todo de pago** desde el primer uso.

Pendientes del cobro:
- **Pasarela** para la web: elegir proveedor (la decisión sigue abierta).
- **Aplicaciones móviles futuras:** las tiendas piden usar su propio sistema de compra dentro de la app para contenido digital. *Por verificar* las reglas vigentes de Apple y Google antes de diseñar el modelo de suscripción, para no tener que rehacerlo.
- **Una suscripción para los dos:** definir qué pasa si uno paga y se desvincula.

### Costo
Cada mensaje cuesta. Hay que controlar el gasto desde el inicio:
- Modelo rápido y económico para explicaciones; reservar uno mayor solo si hace falta calidad.
- **Caché de explicaciones por pasaje:** la explicación general de un pasaje se puede reutilizar entre personas; lo personalizado de la conversación, no.
- Límite diario por persona y tope global diario con corte automático.
- Medir tokens y costo por día en el panel (agregado).

### Privacidad
Las preguntas a un asistente bíblico son de lo más íntimo que guarda la app.
- **Cifrado por campo** para los mensajes, como ya está decidido para los chats de IA.
- El panel **no** lee conversaciones. Solo ve conteos, costo y cantidad de respuestas reportadas.
- Una respuesta reportada solo se adjunta si la persona lo autoriza en ese momento.
- Revisar y documentar los términos de retención de datos del proveedor del modelo, y **no enviar datos identificables** (nombre, correo) en las peticiones.
- Informar en la política de privacidad qué proveedor procesa las conversaciones.

### Datos
- `ai_conversations`: `id`, `user_id`, `origen` (devocional, promesa, versículo), `cita`, `created_at`, `deleted_at`.
- `ai_messages`: `id`, `conversation_id`, `rol`, `contenido` (cifrado), `modelo`, `version_prompt`, `tokens_entrada`, `tokens_salida`, `created_at`.
- `ai_usage_daily`: `user_id`, `fecha_local`, `mensajes`, `tokens`.
- `ai_reports`: reportes de respuesta, con consentimiento.
- `subscriptions` y `entitlements`: cuando exista el cobro.

### Pantallas
- Hoja de conversación a pantalla completa en el móvil, con la cita fija arriba y el texto del pasaje plegable.
- Indicador de mensajes restantes del día.
- Estado de límite alcanzado con la opción de suscribirse.

### Decisiones abiertas
1. ¿Cómo se cobra y desde cuándo? (Ver "Cobro".)
2. ¿Qué proveedor y qué modelo? Fijar presupuesto mensual.
3. ¿Cuánto es la cuota gratuita, si la hay?
4. ¿Quién revisa teológicamente el prompt y una muestra de respuestas?
5. **Por verificar:** límites de duración y de streaming de respuestas en AWS Amplify Hosting. Si no admite respuestas largas con streaming, esta función puede necesitar un servicio aparte.

### Criterios de aceptación
- [ ] La primera palabra llega en menos de 2 s y la respuesta aparece en streaming.
- [ ] Toda cita bíblica de la respuesta resuelve a un pasaje real; las que no, no se muestran como citas.
- [ ] El texto del pasaje que se muestra viene de la caché de la app.
- [ ] Un mensaje con señales de crisis detiene la respuesta normal y muestra recursos de ayuda. Hay pruebas con un conjunto de casos, incluido el de abuso dentro de la pareja.
- [ ] Al alcanzar el límite diario, un mensaje claro dice cuándo se restablece.
- [ ] Borrar una conversación la elimina de verdad, incluidos los mensajes.
- [ ] Ninguna pantalla del panel muestra el contenido de una conversación.
- [ ] El tope global diario corta el servicio con un mensaje y no produce más gasto.
- [ ] La función no se abre a cuentas sin la declaración de mayoría de edad.

---

## 3. Biblioteca recomendada (libros y películas cristianas)

### Objetivo
Que la app sugiera libros y películas cristianas útiles para la etapa y los temas de la pareja, y que sirvan para conversar juntos.

### Por qué encaja
El plan "Conociéndonos a fondo" ya organiza una conversación por semana (fe, familia de origen, conflictos, finanzas...). Una recomendación atada al tema de la semana es más útil que una lista genérica y refuerza el hábito de conversar.

### Alcance
- **Catálogo curado** de libros y películas, cada uno con: tipo, título, autor o director, año, resumen corto, temas, etapa recomendada (noviazgo, prematrimonial, casados), idioma, para quién es y por qué se recomienda en una línea.
- **Recomendaciones por contexto:** en la pestaña Plan, "Para este tema" muestra 1–3 ítems del tema de la semana. En Inicio, una sugerencia ocasional.
- **Para ver o leer juntos:** guardar en una lista compartida de la pareja, con estados *Quiero*, *En curso* y *Terminado*.
- **Después de terminarlo:** 3 preguntas de conversación (como las del check-in) para comentarlo.
- **Calificación privada** opcional (solo la persona la ve hasta que ambos califiquen, con la misma regla de revelado del devocional).

### Fuera de alcance (primera versión)
- Reseñas públicas o comunidad.
- Reproducir contenido o venderlo dentro de la app.
- Recomendaciones generadas por IA.

### Cómo se arma el catálogo
**Supuesto:** contenido editorial curado, no una API de terceros.
- Empieza como semilla en el repositorio, igual que el resto del contenido; pasa a base de datos cuando el equipo quiera editarlo sin desplegar.
- Los enlaces a dónde conseguir o ver cada ítem son externos y de texto libre; **no se promete disponibilidad por país**.
- **Portadas y carteles:** respetar derechos de imagen. Opciones: enlazar a la fuente, o usar un servicio de portadas con sus términos. *Por verificar* los términos de cualquier API de películas o libros antes de usarla en un producto comercial (algunas exigen atribución o licencia comercial).
- Ningún ítem entra sin revisión teológica. El público es interdenominacional: evitar títulos de una sola corriente salvo que se marque.

### Datos
- `catalog_items`: `id`, `tipo`, `titulo`, `autor`, `anio`, `resumen`, `temas[]`, `etapa[]`, `idioma`, `enlace`, `activo`.
- `couple_catalog`: `couple_id`, `item_id`, `estado`, `agregado_por`, `created_at`.
- `catalog_ratings`: `couple_id`, `item_id`, `user_id`, `valor`, con revelado cuando ambos califican.

### Panel de administración
El catálogo es contenido editorial, no contenido de usuarios, así que **sí** puede gestionarse desde el panel: alta, edición, activar o desactivar, con el rol `admin`. Cada cambio queda en auditoría.

### Pantallas
- **Biblioteca** (nueva, desde Pareja o Inicio): pestañas Libros y Películas, filtros por tema y etapa.
- **Detalle de un ítem:** resumen, por qué se recomienda, dónde conseguirlo, preguntas para conversar.
- **Lista de la pareja:** lo que quieren, lo que van leyendo y lo terminado.

### Decisiones abiertas
1. ¿Quién cura el catálogo y con qué criterio? Definir una política editorial.
2. ¿Se permiten enlaces de afiliados? Si sí, hay que decirlo a los usuarios y puede afectar la confianza.
3. ¿Cuántos ítems arrancan? Sugerido: 30 libros y 15 películas, bien elegidos, antes que cientos.
4. ¿Se incluye contenido en inglés?

### Criterios de aceptación
- [ ] En la pestaña Plan, el tema de la semana muestra recomendaciones de ese tema.
- [ ] Cualquiera de los dos puede agregar un ítem a la lista compartida; el otro lo ve.
- [ ] La calificación de uno no se ve hasta que el otro califique.
- [ ] Desactivar un ítem en el panel lo oculta de las recomendaciones pero no de las listas donde ya estaba.
- [ ] Cada alta o cambio del catálogo queda en auditoría.
- [ ] La pantalla funciona sin imágenes (las portadas son opcionales).

---

## 4. Tablero compartido (notas como tablero en línea)

### Objetivo
Un espacio visual donde la pareja junta ideas, sueños, temas por conversar y notas, y los ve a la vez, como un tablero de notas adhesivas.

### Supuesto sobre la idea
La anotación original dice "las notas compartidas se vean como un tablero en línea". Hoy la app **no tiene notas compartidas** como tal (hay acuerdos, afirmaciones y peticiones). Se interpreta como un **tablero de tarjetas** que ambos editan, parecido a Trello o Padlet, y no como un lienzo libre tipo pizarra infinita. Si la intención era el lienzo libre, el esfuerzo sube a XL.

### Alcance (primera versión)
- Un **tablero por pareja**, con **columnas** editables. Columnas iniciales sugeridas: *Por conversar*, *Sueños y metas*, *Ideas de citas*, *Hecho*.
- **Tarjetas** con texto enriquecido (el mismo editor que el devocional), color, autor y fecha.
- **Arrastrar y soltar** para mover tarjetas entre columnas y reordenarlas.
- Crear, editar, **archivar** y **restaurar** tarjetas.
- Ver quién creó cada tarjeta, con su avatar.
- Los dos ven los cambios del otro sin recargar (ver "Tiempo real").

### Fuera de alcance (primera versión)
- Lienzo libre con posición arbitraria.
- Adjuntos e imágenes (siguiente fase, usando S3).
- Comentarios y reacciones por tarjeta.
- Varios tableros por pareja.
- Tablero personal.

### Tiempo real
Es la decisión técnica más importante. La app corre en AWS Amplify Hosting, y **no se asume que admita conexiones persistentes** (WebSocket). *Por verificar* antes de decidir.

Opciones:
1. **Refresco al volver a enfocar la pestaña + sondeo cada 10–15 s** mientras el tablero esté visible. Es simple y suficiente para dos personas; tiene un retraso pequeño.
2. **Servicio gestionado de tiempo real** (por ejemplo, un proveedor de canales publicar/suscribir). Instantáneo, con costo y una dependencia más.
3. **Streaming por eventos del servidor (SSE)**, si el alojamiento lo soporta.

**Recomendación para la primera versión:** la opción 1, con interfaz optimista. Para dos personas y notas que cambian poco, el retraso es aceptable y no añade infraestructura.

### Conflictos
Dos personas pueden editar a la vez.
- **Posición:** usar índices fraccionarios (un número entre los vecinos) para ordenar sin reescribir toda la columna.
- **Contenido de una tarjeta:** última escritura gana, pero con aviso si la tarjeta cambió desde que se abrió ("Beto la editó hace un momento").
- **Borrado:** siempre archivar primero, con "Deshacer". Nada se pierde por un toque accidental.

### Privacidad y desvinculación
- El tablero es **compartido y visible para los dos**. Se avisa al crearlo.
- Al desvincularse, el tablero se **archiva** y deja de ser accesible para ambos, **pero cada quien conserva copia de lo que escribió** (ver "Exportación").
- El panel de administración no muestra tarjetas.

### Datos
- `boards`: `id`, `couple_id`, `created_at`.
- `board_columns`: `id`, `board_id`, `titulo`, `posicion`, `archivada_en`.
- `board_cards`: `id`, `column_id`, `autor_id`, `contenido` (Markdown; cifrado por campo si se decide), `color`, `posicion`, `archivada_en`, `created_at`, `updated_at`.
- Para el sondeo: un `updated_at` del tablero que se compare con una consulta liviana.

### Pantallas
- **Tablero** dentro de Pareja (nueva pestaña) o con entrada propia.
- **Móvil:** **no** usar desplazamiento horizontal de columnas. Mostrar las columnas como un selector (pestañas o lista) y las tarjetas de la columna elegida en vertical. Arrastrar entre columnas se sustituye por el menú **"Mover a..."**, que además es la alternativa accesible.
- **Escritorio:** columnas lado a lado con arrastre.

### Accesibilidad
- Todo el arrastre debe tener alternativa por teclado y por menú. Evaluar `dnd-kit`, que lo contempla.
- Los cambios del otro se anuncian con una región `aria-live` discreta.

### Decisiones abiertas
1. ¿Tablero con columnas o lienzo libre? (Ver "Supuesto".)
2. Mecanismo de tiempo real. (Ver arriba.)
3. ¿Se cifra el contenido de las tarjetas? Mejora privacidad, pero impide buscar por texto en la base.
4. ¿Las columnas las edita cualquiera de los dos?

### Criterios de aceptación
- [ ] Lo que uno agrega aparece en el tablero del otro en menos de 20 s sin recargar.
- [ ] Mover una tarjeta se conserva al recargar y es igual para los dos.
- [ ] Dos ediciones simultáneas de la misma tarjeta no pierden texto en silencio: la persona recibe un aviso.
- [ ] Archivar una tarjeta se puede deshacer; una tarjeta archivada se puede restaurar.
- [ ] En el móvil no hay desplazamiento horizontal de la página.
- [ ] Mover una tarjeta de columna se puede hacer solo con teclado.
- [ ] Al desvincularse, ninguno de los dos accede al tablero, y cada uno puede descargar sus tarjetas.
- [ ] Un tercero no puede leer ni modificar el tablero de otra pareja (prueba de integración, como la de acuerdos).

---

## 5. Recordatorios y avisos

### Dos cosas distintas con el mismo nombre
La anotación dice "una parte de recordatorios" y la captura que la acompaña es una **lista de recordatorios** al estilo de la app Recordatorios de Apple. Pero la app también necesita **avisos automáticos** (devocional, racha en riesgo, aniversario) que el documento de producto ya pide en el módulo 7. Son dos funciones con una base técnica común, así que se documentan juntas pero se pueden entregar por separado:

- **5A. Lista de recordatorios:** lo que la persona o la pareja se anota para hacer o recordar.
- **5B. Avisos del sistema:** mensajes que la app envía sola a una hora.

### Referencia visual: la captura
La imagen muestra la zona de **terminados** de una lista: encabezado con el contador, la acción de borrar y los ítems con un círculo vacío para marcar. De ahí salen estas decisiones de diseño:
- **Círculo a la izquierda** como control principal para completar; es el gesto más usado y debe medir 44 px de zona táctil, aunque el dibujo sea más pequeño.
- **Contador de terminados con acción "Borrar"** en el encabezado de la sección. Con contadores grandes (la captura muestra 1.129) la lista debe **paginar o cargar por tramos** y empezar **plegada**.
- Texto de una línea por ítem, sin adornos, para escanear rápido.
- **"Borrar" elimina los terminados**, y por ser destructivo pide confirmación e indica cuántos se borran.

### 5A. Lista de recordatorios

#### Alcance
- Crear un recordatorio con: título, nota opcional, **fecha y hora** opcionales, **repetición** (nunca, diaria, semanal, mensual), y a quién pertenece.
- **Listas inteligentes:** *Hoy*, *Programados*, *Todos*, *Compartidos*, *Terminados*.
- **Compartidos con la pareja:** cualquiera de los dos puede completar; se ve **quién lo completó y cuándo**.
- **Asignar** un recordatorio compartido a uno de los dos o dejarlo "de los dos".
- Completar con un toque, con animación breve y **"Deshacer"** durante unos segundos.
- Sección **Terminados** plegada, con contador y **Borrar**.
- Agregado rápido: un campo fijo abajo para escribir y guardar en un paso.
- Deslizar para borrar en el móvil, con alternativa por botón.

#### Fuera de alcance (primera versión)
- Subtareas, etiquetas y prioridades.
- Recordatorios por ubicación.
- Integración con calendarios externos.

#### Datos
- `reminders`: `id`, `owner_id`, `couple_id` (nulo si es personal), `titulo`, `nota`, `due_local` (fecha y hora local), `zona`, `due_utc`, `repeticion`, `asignado_a`, `completado_en`, `completado_por`, `created_at`.
- `reminder_deliveries`: `reminder_id`, `fire_at`, `canal`, `estado`, con índice único `(reminder_id, fire_at, canal)` para que **un aviso no se envíe dos veces**.

#### Repetición y zona horaria
- Guardar la **hora local y la zona** (IANA), no solo el instante UTC: "a las 7:00" tiene que seguir siendo las 7:00 tras un cambio de horario.
- Calcular el siguiente disparo al completar o al enviar, y guardar `due_utc` ya resuelto.
- Si la persona cambia de zona, los recordatorios con hora local se recalculan.

### 5B. Avisos del sistema

#### Alcance
Los que pide el documento (módulo 7) y los que ya se desprenden de lo construido:
- **Recordatorio diario del devocional** a la hora que la persona elija.
- **Racha en riesgo**, máximo **una por día**.
- **Versículo del día** (sección 1) por la mañana, opcional.
- **Mensaje recibido:** una palabra de afirmación nueva; la pareja respondió el devocional o el check-in.
- **Mesiversario y aniversarios** (ya hay "próximo hito" en el espacio de pareja).
- **Invitación pendiente:** si la pareja no aceptó en 3 días (el documento lo menciona).
- **"Estoy orando por ti":** aviso a la pareja cuando la otra persona lo toca.

#### Preferencias de la persona
Pantalla en Ajustes con cada tipo de aviso, canal y hora, **todo apagado por defecto salvo lo esencial** y con un **horario de silencio**. Una persona debe poder callar todo en un toque.

#### Canales
| Canal | Estado | Nota |
|---|---|---|
| Correo | Listo (SendGrid) | Sirve para avisos que no son urgentes. Cuidado con enviar demasiado. |
| Push | Pendiente de elegir (OneSignal u otro) | El canal natural para la mayoría de los avisos. Requiere permiso del navegador y la PWA instalada. |
| SMS y WhatsApp | Twilio decidido; casos de uso sin definir | Cuesta por mensaje y exige consentimiento explícito. Reservar para avisos críticos o dejarlo fuera. |

**Todo aviso que salga por un proveedor externo es genérico:** "Tienes un recordatorio" o "Tu pareja te escribió", con un enlace a la app. Nunca el título del recordatorio ni el texto de un mensaje.

### La pieza técnica que lo habilita: el programador de tareas
Nada de esto funciona sin algo que **se ejecute a una hora**. Next.js no tiene tareas programadas por sí mismo y **Amplify Hosting no las ofrece en su servicio de alojamiento** (*por verificar*). Opciones:

1. **Programador de AWS (EventBridge Scheduler) que llame a una ruta protegida** de la app cada minuto o cada pocos minutos. La ruta busca lo que vence y lo envía. Se mantiene dentro de AWS, que es donde ya está el despliegue.
2. **Una función de AWS Lambda separada**, programada, que lea de la base de datos y envíe.
3. **Un servicio externo de cron** que llame a la ruta. Más simple pero añade un tercero.

**Recomendación:** la opción 1, con la ruta protegida por un secreto y limitada a un tramo de tiempo para que sea idempotente.

Reglas para el envío:
- **Idempotencia:** la tabla `reminder_deliveries` impide duplicados si la tarea corre dos veces o se reintenta.
- **Tope diario** por persona para los avisos automáticos.
- **Tolerancia de retraso:** si la tarea se atrasa, no enviar avisos de hace horas como si fueran nuevos.
- **Registro:** igual que el registro de correos, guardar envíos y fallos para el panel de salud del sistema.

### Panel de administración
Solo agregados: avisos enviados por tipo y canal, tasa de fallo, personas que desactivaron avisos. Nunca el contenido de un recordatorio.

### Pantallas
- **Recordatorios** (nueva entrada de navegación o dentro de Inicio): listas inteligentes, agregado rápido, sección Terminados.
- **Detalle de un recordatorio:** título, nota, fecha y hora, repetición, asignación.
- **Ajustes → Avisos:** tipos, canales, hora y silencio.

### Decisiones abiertas
1. **Alcance de la primera entrega:** ¿solo 5A, solo 5B, o ambos? Lo más pequeño que da valor es 5B con el recordatorio del devocional por correo.
2. **Programador de tareas:** confirmar la opción 1 y verificar cómo se protege la ruta.
3. **Canal push:** elegir proveedor.
4. ¿Twilio entra en esta fase o se pospone?
5. ¿Los recordatorios personales también son visibles para la pareja? **Supuesto:** no; solo los marcados como compartidos.

### Criterios de aceptación
- [ ] Un recordatorio de las 7:00 se dispara a las 7:00 locales antes y después de un cambio de horario.
- [ ] Si la tarea corre dos veces en el mismo minuto, el aviso llega una sola vez.
- [ ] Completar un ítem compartido muestra quién lo completó y cuándo.
- [ ] "Borrar" pide confirmación con el número exacto de ítems y no toca los pendientes.
- [ ] Con 1.000 terminados, la pantalla abre sin lentitud perceptible (la sección Terminados carga por tramos).
- [ ] Ningún correo ni push contiene el título ni la nota de un recordatorio.
- [ ] Desactivar un tipo de aviso lo detiene de inmediato, sin esperar al próximo ciclo.
- [ ] El horario de silencio retrasa el aviso hasta su fin, y los avisos urgentes del sistema lo respetan salvo que la persona los marque como importantes.
- [ ] No se envían más de un aviso de "racha en riesgo" por persona y día.
- [ ] El círculo para completar mide 44 px de zona táctil y es operable con teclado.

---

## Pendientes para decidir (todos juntos)

| Tema | Pregunta | Afecta a |
|---|---|---|
| Cobro | ¿Cómo y cuándo se cobra? ¿Qué pasarela? | 2 |
| Cobro | ¿Qué pasa si uno de la pareja paga y se desvincula? | 2 |
| IA | Proveedor, modelo y presupuesto mensual | 2 |
| IA | Límites de duración y streaming en Amplify Hosting | 2 |
| Contenido | Traducción bíblica y estado legal | 1, 2 |
| Contenido | Quién hace la revisión teológica | 1, 2, 3 |
| Contenido | Política editorial del catálogo | 3 |
| Técnica | Mecanismo de tiempo real del tablero | 4 |
| Técnica | ¿Tablero con columnas o lienzo libre? | 4 |
| Técnica | Programador de tareas (EventBridge u otro) | 5 |
| Canales | Proveedor de push; uso de Twilio | 5 |
| Producto | Alcance de la primera entrega de recordatorios | 5 |

## Qué falta saber antes de empezar

- Qué se entiende por "tablero en línea": el supuesto (columnas con tarjetas) debe confirmarse.
- Si el cobro es obligatorio para lanzar el asistente, o puede salir primero como beta por invitación.
- Si la lista de recordatorios (5A) es prioridad o basta con los avisos automáticos (5B).
