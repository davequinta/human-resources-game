# Pruebas de Presage

El 26 de diciembre de 2026 se probó en Mac con [`mac-probe`](../mac-probe), solo con la cara de David. **La sonrisa que se pide, el parpadeo y los ojos cerrados se pueden leer.** Falta ver la sonrisa que se sale sola y probar con otras personas. En un iPhone real no se ha probado nada.

Si la sonrisa y el parpadeo fallan los dos, no hay juego.

## Qué hay que comprobar

| # | Qué | Se mide con | Resultado en Mac |
| --- | --- | --- | --- |
| 1 | El SDK compila y arranca en el iPhone | Abrir `prueba-presage` | Sin probar. En esta Mac no hay Xcode |
| 2 | Los puntos de la cara llegan y siguen el movimiento | Prueba de expresiones | Sí, 478 puntos |
| 3 | Lee la sonrisa que te pide | Prueba de expresiones, ronda marcada | Sí, la grande y la chiquita |
| 4 | Nota la sonrisa que se te sale sola | Prueba de expresiones, los seis textos | **Sin saber.** Con tres chistes del guion no sonrió |
| 5 | La cara quieta no dispara nada | Prueba de expresiones, cara relajada | Sí, si la cara seria se mide justo antes. Hablar sí puede disparar |
| 6 | Nota cuando te tapás y volvés | Prueba de expresiones, al final | Sin probar a propósito. Hubo cortes de 1 a 2 s y la lectura volvió sola |
| 7 | El pulso sale, y en cuánto tiempo | Prueba de latidos | Sí, entre 14 y 25 s. Falta compararlo con un reloj |
| 8 | Lee un parpadeo normal | `mac-probe`, prueba 2 | 5 de 5 en la segunda prueba guiada, 0 en la primera |
| 9 | Lee los ojos cerrados a propósito, unos 0.8 segundos | `mac-probe`, prueba 2 | Sí, con los párpados. Se probó con unos 8 s, no con 0.8 |

La 3 y la 4 deciden. La 7 no frena nada, porque el pulso solo mueve las luces.

## Cómo se probó

- **Equipo:** Mac con Apple Silicon, SDK de Node 3.5.0 en Electron, sin Xcode. No quedó anotado qué cámara ni qué luz hubo en cada prueba.
- **Persona:** solo David, con lentes puestos en las dos pruebas guiadas.
- **Pruebas:** dos libres, de 67 y 44 s, y dos guiadas, de 123 y 119 s. Los números de abajo son de las guiadas, si no se dice otra cosa.
- **Velocidad:** entre 26 y 29 lecturas de expresión por segundo.

Es una sola cara. Sirve para arrancar, no para decir que a todos les funciona.

## Qué se descubrió

### Sonrisa

`happy` funciona casi como un interruptor: dice qué tan seguro está, no qué tan grande es la sonrisa. El tamaño sale de la boca. Aquí 0% es la cara seria y 100% es la sonrisa grande de esa misma prueba, promediando el ancho de la boca y la subida de las comisuras.

| Momento | `happy` | Con la cara seria del inicio | Con la cara seria de justo antes |
| --- | --- | --- | --- |
| Sonrisa chiquita, prueba 1 | 2 a 10 | 15% | 26% |
| Sonrisa chiquita, prueba 2 | 99 | 48% | 52% |
| Tres chistes, sin sonreír | 0 | hasta 21% | hasta 10% |
| Hablando, prueba 1 | 2 a 53 | hasta 51% | hasta 54% |
| Hablando, prueba 2 | 0 a 68 | hasta 43% | hasta 37% |

La última columna se calculó después, con promedios por segundo.

- **La cara seria se tiene que medir justo antes de cada escena.** Con la del inicio, una sonrisa chiquita (15%) y una cara seria (hasta 21%) se confunden. Con la de justo antes se separan: 26% contra 10%. La boca no vuelve exactamente a su lugar después de sonreír, y mover la cabeza también cambia la medida.
- **Hablar puede parecer sonrisa** y pasar del 40%. No se sabe si David también sonrió un poco al hablar.

### Ojos

- **Parpadeo:** en la segunda prueba guiada Presage vio los 5 que se pidieron, con lentes. En la primera no vio ninguno en dos minutos. En las libres vio 6 y 2. Los lentes solos no explican el 0, porque los andaba en las dos guiadas.
- **Ojos cerrados:** Presage marca el parpadeo, no cuánto duran cerrados. Con los ojos cerrados unos 8 s, su lectura más larga fue de 0.20 s. Hay que usar los párpados, que bajaron de 0.30 a 0.17.
- **Una sonrisa grande achica los ojos.** En la primera prueba los bajó a 0.11, menos que al cerrarlos (0.15), y el cálculo la confundió con ojos cerrados. Por eso no se miden los ojos mientras hay sonrisa.

### Otras lecturas de la cara

- **Cejas:** se notan con los puntos, de 0.21 a 0.26. Presage no lo marcó como "surprise", sino como "fear" o "neutral".
- **Hablar:** `talking` no sirve. Se activó al empezar o terminar una sonrisa y casi nunca mientras David hablaba.
- **Emociones:** la cara seria salió "sad" por ratos, y la sonrisa chiquita salió "contempt". Confirma la regla de decir qué gesto se vio y nunca qué siente la persona.

### Cuerpo

- **Pulso:** la primera lectura llegó entre los 14 y los 25 s, y terminó con confianza de 97 a 100 en las guiadas.
- **Respiración:** terminó inestable en una guiada y estable en la otra. Hablar y no enseñar el pecho la afectan, según la documentación.
- **HRV:** necesita 60 s completos. Salió en una de las dos guiadas, a los 69 s. Es muy lenta para el juego.
- **EDA:** llega, pero no se sabe qué tan buena es.
- **Lo que Presage no entrega:** amplitud de respiración, apnea, línea base y relación entre inhalar y exhalar.

Los valores de pulso y HRV de David no se anotan aquí, porque son datos de salud y el repo va a ser público.

### Datos que salen de la computadora

- **Una IA recibe datos sin que uno lo pida.** Con pulso y respiración activos, el SDK manda pulso, HRV y respiración a Presage y a un modelo de lenguaje. [Está documentado](https://presagetech.com/docs/smartspectra-sdk/llm-insights), y en las pruebas llegaron las respuestas. No se encontró cómo apagarlo. Hay que decirlo en la sección de datos del post.
- **Sus respuestas no son confiables.** Comentó una HRV que ella misma marcó con 0% de confianza.
- **Presage dice que para eso no manda video ni imágenes de la cara.** Los puntos, las expresiones y los parpadeos no salen en la lista de lo que manda.

### Plataforma

- No hay SDK para navegador. Hay para iPhone, Android, C++, Node con Electron y Windows, y entregan los mismos datos.
- El iPhone puede ser la cámara de la Mac, pero usa la de atrás.
- Necesita internet para validar la key y bajar sus modelos.
- La cuenta pasó de 3000 a 2986 créditos en todo el día de pruebas.

## Qué propone esto para el juego

Es propuesta. David no la ha aprobado y `guion/guion.json` no se ha tocado.

| Tamaño de la sonrisa | Qué pasa |
| --- | --- |
| 40% o más, por 0.4 s | Cuenta como sonrisa, igual que en el guion |
| De 20% a 40% | El alien duda y pregunta |
| Menos de 20% | No pasa nada |

- Medir la cara seria justo antes de cada escena.
- Si los ojos no se leen bien cuando el alien los cuenta, no usar el parpadeo como signo y ofrecer el botón.
- Que el jugador no tenga que hablar mientras se mide su cara.

## Qué falta probar

- La sonrisa que se sale sola, con alguien que no conozca el guion. Es lo más importante.
- Otras 3 a 5 personas, con distinta luz.
- Ojos cerrados solo 0.8 s.
- Con y sin lentes, sin cambiar nada más.
- El pulso contra un Apple Watch.

## Dudas abiertas

- La documentación no dice de forma directa si los puntos de la cara se quedan siempre en el dispositivo. No aparecen en lo que se manda a la IA. Hay que resolverlo antes de escribir la sección de datos del post.

**Resuelta:** el orden de los 478 puntos es el de MediaPipe. La documentación enlaza esa numeración, y en las pruebas la boca, los ojos y las cejas respondieron como se esperaba.

## Cómo agregar otra prueba

Corré `mac-probe`, dale **Copy results** y anotá aquí la fecha, la cámara, la luz y si la persona usa lentes. No pegués el resultado completo, porque trae el pulso y la HRV.
