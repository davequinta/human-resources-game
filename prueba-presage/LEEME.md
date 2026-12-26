# Prueba de Presage: expresiones y latidos

Para *A Smile Means ___* la que manda es la de **expresiones**. La app se llama BeatBid porque nació para otra idea.

App chica de iPhone con dos pruebas, para decidir la idea antes de armarla:

- **Expresiones:** ¿Presage nota una reacción chiquita y espontánea? De eso depende la historia que te lee la cara.
- **Latidos:** ¿se puede sacar cada latido a tiempo? De eso depende BeatBid. Presage no avisa cada latido, la app los busca en la onda del pulso.

## Qué está probado y qué no

- **Probado en Linux:** las dos pruebas con datos inventados. Latidos con pulso de 45 a 150, ruido, cortes y movimiento. Expresiones con caras chiquitas, sorpresa leída como neutral, datos trabados y manos que no tapan bien.
- **Revisado, sin compilar en Xcode:** la pantalla y la conexión con Presage. Los nombres del SDK salen de la documentación 3.5.0, pero se revisaron contra una copia hecha a mano, no contra el paquete real.
- **Sin probar:** nada se ha corrido con una cara, una cámara ni una API key.

## Correrla

Necesitás Xcode 15 o más nuevo y un iPhone con iOS 17 o más. El simulador no tiene cámara.

1. Creá tu cuenta de Presage y copiá tu API key. La guía oficial tiene el enlace del portal: https://presagetech.com/docs/smartspectra-sdk/swift/option-1-api-key.md
2. Abrí `BeatBid.xcodeproj` y esperá a que Xcode baje el paquete SmartSpectra 3.5.0.
3. En la terminal, desde `prueba-presage/`, corré `cp Config/Secrets.example.xcconfig Config/Secrets.xcconfig`. Abrí el archivo nuevo en Xcode y cambiá `PEGA_TU_KEY_AQUI` por tu key, sin comillas. Git ignora ese archivo.
4. Entrá al proyecto BeatBid, target BeatBid, **Signing & Capabilities**, y elegí tu Team (sirve tu Apple ID gratis). Si dice que el Bundle Identifier ya existe, cambiale el final.
5. Conectá el iPhone, elegilo arriba y dale Run. Si lo pide, activá Ajustes > Privacidad y seguridad > Modo de desarrollador. Si no abre la app, confiá en tu cuenta en Ajustes > General > VPN y gestión de dispositivos.

## Prueba de expresiones, unos 2 minutos

1. Apoyá el iPhone, con luz pareja de frente. Subile algo al volumen: suena dos veces.
2. Tocá **Probar expresiones** y seguí la pantalla.
   - Primero cara relajada, y después seis textos cortos. **Solo leelos, no actués**, y contestá si se te movió la cara.
   - Después sonrisa, sorpresa, tristeza, enojo y neutral, una ronda marcada y otra chiquita.
   - Al final te tapás la cara con las manos y volvés a aparecer.
3. Tocá **Copiar resultado** y pegalo en el chat.

Los textos solo sorprenden una vez. La segunda corrida trae otros, y de ahí se repiten. Si casi no moviste la cara, el resultado sale dudoso: probala con otra persona que no los haya visto.

### Con qué resultado seguimos

Manda la reacción espontánea. Los límites son criterio nuestro, no de Presage, y con seis textos esto orienta, no demuestra.

| Qué | Seguimos | Dudoso | Soltamos |
|---|---|---|---|
| Reacción espontánea | nota 2 de cada 3 e inventa 1 de cada 4 o menos | en medio, o reaccionaste menos de 2 veces | nota menos de 1 de cada 3, o inventa más de la mitad |
| Cada cara | la lee bien las dos veces, o sale con tu cara calibrada, en 1.5 s o menos | la lee bien solo una vez, o tarda más | no la distingue |
| Taparte y aparecer | te pierde y te halla en 1.5 s o menos | tarda más | no nota que te tapaste, o no te halla en 3 s |

El resultado general también pide que salgan bien al menos 3 de las 5 caras.

**Calibrada** quiere decir que la app aprende tus caras marcadas y trata de reconocer las chiquitas, que no usó para aprender. Hace falta porque a otra persona del reto Presage le leyó las cejas levantadas como neutral y la cara relajada como triste. Para eso también mide boca y cejas con los puntos de la cara.

Presage no documenta el orden de esos puntos. La app prueba el orden de MediaPipe y lo descarta si no tiene forma de cara. Si pasa eso, el resultado dice "no pude medir boca ni cejas".

## Prueba de latidos, unos 3 minutos

1. Tocá **Probar latidos** y quedate quieto 40 segundos. De ahí sale tu pulso en reposo.
2. Tocá **Contar los que siento**. Con una mano en el cuello, tocá el círculo en cada latido hasta llegar a 30, y después **Terminar**. Ahí la app no suena ni muestra latidos, para que no toqués con ella.
3. Hacé 15 sentadillas, volvé a sentarte y mirá si el pulso y el precio reaccionan.
4. Tocá **Parar** y después **Copiar resultado**.

### Con qué resultado seguimos

| Qué | Seguimos | Dudoso | Soltamos |
|---|---|---|---|
| Primer latido usable | hasta 25 s | hasta 45 s | más |
| Retraso del latido (el peor 5% queda fuera) | hasta 1 s | hasta 2 s | más |
| Diferencia con el pulso de Presage | hasta 8% | hasta 15% | más |
| Latidos parejos | 88% o más | 75% o más | menos |
| Tiempo con buena señal | 80% o más | 60% o más | menos |
| Contra los que sentís | hasta 10% | hasta 20% | más |

Las sentadillas y el movimiento bajan "Latidos parejos" y "Buena señal". Si solo fallan esas dos, repetí sin sentadillas antes de soltarla.

"Diferencia con el pulso de Presage" sale de la misma señal, así que solo dice que el detector no se equivoca al leerla. La prueba independiente es la de los latidos que sentís.

Si sale "Variación del retraso" en vez de "Retraso del latido", las muestras traen otro reloj. La app no puede medir el retraso total y lo marca como dudoso.

Esto no contesta si una subasta de verdad te acelera el corazón. Eso se ve hasta jugar.

## Si algo falla

- **Missing package product SmartSpectra:** File > Packages > Reset Package Caches.
- **Falta tu API key:** revisá `Config/Secrets.xcconfig` y volvé a darle Run.
- **Error de compilación:** copiá el texto completo en el chat.

## Archivos

- `BeatBid/`: la app. `PresageFeed.swift` es lo único que toca el SDK.
- `Core/`: detector de latidos, prueba de caras y mediciones, sin nada de Apple. Pruebas: `cd Core && swift test`.

La telemetría del SDK va apagada (`enableTelemetry = false`). La app no guarda video. Tu pulso y los puntajes de tu cara quedan en un CSV temporal que solo sale si vos lo compartís con **Guardar datos**. Nada de esto es un dato médico, ni dice qué sentís: solo lee la expresión.
