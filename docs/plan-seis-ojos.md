# Plan: seis ojos y una primera sonrisa

Segunda versión, 26 de diciembre de 2026. **Aprobada por David, programada en [`game/`](../game) y con las frases grabadas. Falta probarla con una cara de verdad.** Sale de una idea de David (que el alien empiece raro y cambie mientras te analiza), de la crítica de ChatGPT y de la de un agente que hizo de director de juegos. Reemplaza el guion de [prototipo.md](prototipo.md).

## La idea en una frase

Contesta una criatura inquietante que podría atacar tu planeta, y terminás enseñándole a sonreír con tu propia cara.

## La historia

Hacés clic en un anuncio de un crucero gratis. Era una trampa: por ahí se meten a tu compu y te llaman. La nave está detrás de la luna, decidiendo si saluda o ataca. Llevan 19 años con la trampa puesta y solo vos caíste, así que ahora hablás por toda la humanidad. Entienden las palabras, pero nunca han visto una sonrisa. Lo que digás que significa la tuya es lo que van a creer.

- **Por qué vos:** porque le diste clic al crucero gratis. Nadie más lo hizo.
- **Por qué contestás:** porque la llamada es sobre tu crucero.
- **Por qué te ve la cara:** porque es una videollamada en tu Mac. Ya no se habla de teléfonos.

## Las reglas

1. **Un solo gesto con significado:** la sonrisa. El parpadeo solo le llama la atención una vez, y la historia no depende de que se detecte. Sin cejas ni pulso.
2. **No sonríe hasta que vos le enseñés.** Antes tiene la boca recta y no tiene cachetes. Con Danger tampoco sonríe después, hasta el final.
3. **Danger es una amenaza**, no un aviso.
4. **El juego dice qué gesto vio, nunca qué sentís.**
5. **El hackeo es de mentira y se nota.** El anuncio y la terminal salen solo dentro de la ventana del juego, no imita avisos de macOS y la cámara nunca se prende antes de **Answer**.

## El guion

**0. La trampa.** Lo primero que se ve es un anuncio feo a propósito: *Congratulations! You are visitor number 1,000,000 and you have won a FREE CRUISE.* Botón: **Claim my free cruise**. Abajo, chiquito: *Ship may vary. Planet may vary.*

Al hacer clic, la ventana se vuelve una terminal, unos 5 segundos. El texto se escribe solo, y se puede saltar con un clic.

```
> bait: free cruise
> sent to: everyone
> clicked by: 1 human
> guessing password ............ "password"
> accepted. that was worrying
> cruises available: 0
> calling the winner
```

> Incoming video call. Unknown caller. It's about your cruise.

Botones: **Answer** y **Not now**. Debajo, fuera de la broma y en letra clara, qué lee la cámara y que no se guarda nada.

Al contestar se prende la cámara. Lo que tarda Presage en arrancar se usa para esto:

```
> connecting
> connection established
> looking for a face
> found one
```

Se apaga el texto y se abren seis ojos en lo oscuro.

**1. Contacto, unos 30 segundos**

| Dice | Se ve |
| --- | --- |
| Hello? Is this Earth? ... Finally. Nineteen years. ... Somebody clicked on the free cruise. | Seis ojos fijos en vos. Dos voces a la vez |
| We're parked behind your moon. We're deciding: say hello, or attack. ... It's close. | Una silueta enorme. En la ventana, la Tierra asomada detrás de la luna |
| **Why me?** You clicked. Nobody else did. ... So you speak for everyone. | |
| **Say hello!** That's one vote. ... You speak for everyone. | |
| Hold still. I'm counting your eyes. | Los seis ojos te revisan. Se mide tu cara seria |
| **Si parpadeás:** Hey. Hey. ... What was that? With your eyes. ... Is that a signal? | Los seis ojos se te clavan |
| Let me try. ... I seem to have lost some. | Cierra los seis y solo se abren dos. Se prende la luz y queda una sola voz |
| **Si no se detecta un parpadeo:** Two. ... Is that all? ... I'll put some away. | Cuatro ojos se hunden en la gelatina, por pares. También se prende la luz y queda una sola voz |
| You're a human? ... Good. We tried a potato first. More eyes. Never answered. | Dos ojos, boca recta |

**2. La primera sonrisa, unos 21 segundos**

| Dice | Se ve |
| --- | --- |
| Humans do a thing with the mouth. The corners go up. Could you show me? | Se acerca |
| Oh. ... Is that a weapon? | Sonreíste: se echa para atrás y se le sale un ojo |
| Everybody act normal. | Se lo dice a la tripulación, de lado |
| My turn. ... Do it with me. | **Cuatro segundos en vivo:** si subís las esquinas, él también. Si las bajás, las baja. Tarde y chueco. Le salen los cachetes |
| What does it mean? ... I'm telling everyone. | Se queda con la sonrisa chueca |

Botones: **Danger** y **Hungry**.

**3. Tu palabra, unos 15 segundos**

La nave reacciona a tu sonrisa **desde que escogés**. Si te reís de lo que dice, suben los escudos o cae comida.

| Danger | Hungry |
| --- | --- |
| *(Se le salen los seis ojos y se le borra la sonrisa)* I just threatened you. ... Was it a big threat? | *(Se mira la boca)* Oh. ... Apparently, I'm hungry. |
| The crew wants to see yours. | The crew wants to see yours. |
| *(Luz roja, puertas, escudos)* Shields at maximum. ... Very clear. ... Please put it away. | *(Ración, bandejas, lluvia de comida)* The kitchen has been notified. ... All seven kitchens, actually. |

**4. Juego libre, 10 segundos.** Nadie te pide nada.

**5. La decisión, unos 8 segundos**

| Danger | Hungry |
| --- | --- |
| We've decided not to attack. ... You're clearly armed. | The attack is cancelled. ... Everyone's at lunch. |
| *(Sonríe solo, chueco)* Goodbye, human. ... Danger to you, too. | *(Sonríe solo, chueco)* Goodbye, human. ... Stay hungry. |

Pantalla final: **A Smile Means Danger** o **A Smile Means Hungry**. Botón **Call back**.

Medido con un jugador simulado: entre 103 y 112 segundos desde que se abren los ojos, contando lo que ese jugador tarda en responder. Son más de los 84 que se habían calculado.

## Cómo se ve el alien

- Sigue siendo de gelatina, y por eso puede esconder ojos. Una boca, sin nariz y sin dientes.
- Los cuatro ojos de más son más pequeños y van separados. Al cerrarse se hunden por completo, sin dejar bultos.
- El ojo que se escapa sale una sola vez, con el susto. Los seis salen una sola vez, con Danger.
- Da miedo por quieto y por mirar fijo, no por feo.

## Qué cambió con la crítica del director

| Dijo | Qué hacemos |
| --- | --- |
| Quitar lo del parpadeo: nadie sabe que cuenta, y él acaba de pedir que no te movás | Se quitó, y David lo arregló: ahora el alien dice que lo vio y pregunta si es una señal. Si no se detecta, usa otra línea |
| Que la primera imitación sea en vivo, para que se note | Sí |
| Danger significaba dos cosas, amenaza y aviso | Sí. Ahora siempre es amenaza |
| Con la cara en reposo todavía sonríe y tiene cachetes | Sí. Se revisó en el código y es cierto |
| La nave se quedaba esperando una cara seria justo después del chiste | Sí. Reacciona desde que escogés |
| Quitar los botones del contacto | A medias. Se quita la pregunta de si sos humano, y queda **Why me?**, porque contesta lo primero que uno se pregunta |
| Que tu palabra cierre la historia | Sí |

## Si se hace la historia completa

En el [guion corto](guion-corto.md) hay que cambiar las líneas de Danger que hablan de "warning". Los cuarenta aliens empezarían como puros ojos en lo oscuro.

## Después, si lo principal ya funciona: escribir tu propia palabra

Un tercer botón, **Something else**, donde escribís qué significa tu sonrisa. La API de Claude escribe la reacción del alien y escoge cuál de las reacciones de la nave usar, y ElevenLabs la dice. El título sale con tu palabra.

- A Claude solo le llega la palabra. Nunca la cara, el video ni las lecturas de Presage.
- Sin key de Claude, ese botón no sale y el juego funciona igual con Danger y Hungry.
- Hay que resolver la espera, las palabras ofensivas y ponerle la segunda garganta a una voz en vivo.
- Cambia una decisión vieja: "todo escrito de antemano, sin IA en vivo".

## Orden de trabajo

1. **Jugar lo que ya está, con David y una o dos personas que no sepan nada.** Si no les lee la sonrisa, eso se arregla primero.
2. Una imagen quieta de los seis ojos, y escuchar el cambio de dos voces a una. Si da asco o no se nota, se cambia antes de seguir.
3. Programar el alien, la imitación en vivo y el guion.
4. Grabar las líneas nuevas con la misma voz.
5. Jugarlo otra vez con alguien nuevo.
