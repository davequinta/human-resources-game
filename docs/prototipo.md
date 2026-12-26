# Prototipo de 60 segundos

Aprobado por David el 26 de diciembre de 2026. **El guion y el alien de este documento ya se reemplazaron por los de [plan-seis-ojos.md](plan-seis-ojos.md), que es lo que está en [`game/`](../game).** Siguen valiendo las preguntas para probarlo y las decisiones técnicas. El guion completo del juego está en [guion-corto.md](guion-corto.md). Este documento junta lo que dijeron los revisores y ChatGPT ([las opiniones completas](revision-de-la-idea.md)) con lo que Presage sí lee ([las pruebas](pruebas.md)).

## Qué tiene que contestar

1. ¿Lee la sonrisa de alguien que no es David?
2. ¿La persona entiende que su cara movió la nave, sin que se lo expliquen?
3. ¿Sonríe otra vez por su cuenta, solo para ver qué pasa?

Si la 3 sale que sí, ahí está el juego.

## Guion

**0. La llamada.** *Unknown number. Very unknown. Wants to see your face.* Explica qué se lee y qué no se guarda. Botones: **Answer** y **Not now**.

**1. Contacto**

> Hello? Is this Earth? ... We've been calling for nineteen years. You're the first one to answer.
>
> Hold still, please. I need to count your eyes. ... One. ... Two. ... Two eyes! Are you a human?

Mientras cuenta, se mide la cara seria.

| Botón | Contesta |
| --- | --- |
| Yes. | Good. We tried calling a potato first. ... More eyes, but it never answered. |
| I think so. | Close enough. It's been nineteen years. |

> Your face is moving. Is that a weapon?

| Botón | Contesta |
| --- | --- |
| It's my face. | It's on the front. That's where I would put a weapon. |
| Yes. | Thank you for being honest. ... Everybody act normal. |

**2. La palabra**

> Humans do a thing with the mouth. The corners go up. Could you show me?

Sonreís, y él te copia con retraso y chueco.

> Like this? ... Mine appears to be slightly crooked. ... What does it mean?

Botones: **Danger** y **Hungry**.

**3. El mensaje**

> Understood. I'll inform the crew.

Espera a que la cara vuelva a estar seria y la mide otra vez.

> Everyone, our human is going to send us a message. ... Whenever you're ready.

| Tamaño de la sonrisa | Danger | Hungry |
| --- | --- | --- |
| Desde 20% | Parpadea una luz roja | Aparece una ración |
| Desde 40% | Se cierran las puertas | Llegan bandejas |
| Desde 75% | Escudos y alarma general | La cabina se llena de comida |

| Palabra | Dice |
| --- | --- |
| Danger | Shields at maximum. ... Thank you for the warning. We didn't even know we were in danger. |
| Hungry | The kitchen has been notified. ... All seven kitchens, actually. |

Si no sonríe en 8 segundos: *Take your time. We've had practice waiting.*

**4. Juego libre, 15 segundos.** Él no pide nada. La nave sigue reaccionando a cada sonrisa. Aquí se ve si la persona juega sola.

## El alien

Una criatura de gelatina que flota, en 3D y hecha con código (Three.js). Sin nariz, orejas, brazos ni piernas.

- **Ojos** enormes, como el 65% del ancho del cuerpo, con pupilas oscuras y un brillo.
- **Escucha:** se inclina un poco.
- **Se asusta:** se estira, abre los ojos y se le achican las pupilas.
- **Copia tu sonrisa:** 350 a 500 ms tarde. Primero sube un lado de la boca y después intenta con el otro.
- **Colores:** cuerpo `#83CEB7`, sombra `#367C81`, ojos `#FFFDF0`, pupilas `#132B35`, mejillas `#ECBBB3`, fondo `#0B1420`.

## Decisiones técnicas

- Carpeta nueva, `game/`. No se toca `mac-probe` ni la app de iPhone.
- Electron, ventana horizontal de 1280 × 720 (antes era vertical), con selector de cámara.
- Solo se piden las lecturas de la cara. Sin pulso ni respiración, que son los datos que el SDK manda a la IA de Presage.
- Voz de ElevenLabs, modelo `eleven_v4`, grabada de antemano y con subtítulos. Si a una línea le falta la grabación, la dice la voz de la Mac.
- Los porcentajes de la sonrisa son de arranque y salen de una sola cara.
- Las reacciones no castigan: sin puntos, sin vidas y sin perder.

## Lo que se agregó al programarlo

- **Tu cámara se ve en un círculo**, como en una videollamada.
- **Hang up** apaga la cámara en cualquier momento.
- **Botón *I'm doing it.*** Sale si en unos 16 segundos no se detecta la sonrisa, para que nadie se quede trabado.
- **La escala se ajusta a cada persona** con la primera sonrisa que enseña, entre 0.7 y 1.4 veces la de David.
- **Test notes**, al final: cuántas sonrisas hubo en cada parte, qué tan grandes y si hizo falta el botón. No se guardan. Abrilas después de hacer las preguntas.

## Después de probarlo

Preguntar en este orden, sin dar pistas:

1. ¿Qué acaba de pasar?
2. ¿Qué hiciste para que eso ocurriera?
3. ¿Qué pensás del que te llamó?
4. ¿Hubo algún momento en que no supiste qué hacer?
5. ¿Qué fue lo más memorable?
