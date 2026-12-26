# Primer contacto: guion y diseño

Le enseñás a un alien qué significa tu sonrisa. Después, esa regla te mete en problemas cuando se te sale. Aquí está el guion completo.

## La historia en corto

Te entra una videollamada del espacio. El que llama ve que tu cara se mueve y pregunta si es un arma. Te pide el gesto que hacen los humanos con la boca, y vos escogés qué significa: **Friend**, **Danger** o **Hungry**. Él se lo cree y se lo cuenta a toda la nave.

Después te pone enfrente algo que da risa. Si se te sale la sonrisa, la nave actúa según la palabra que vos le diste.

### Por qué te llama a vos

Porque sos el único que contestó. La nave está parada detrás de la luna y tiene que decidir si saluda, se defiende o se va. El traductor lleva 19 años marcando números de la Tierra, y nadie contesta a desconocidos.

Entienden nuestras palabras, pero no nuestras caras. En su especie, **cada gesto significa una sola cosa**, y por eso necesitan que alguien les diga qué significa el nuestro. Como fuiste el único que contestó, tu palabra queda como la oficial de toda la humanidad.

- **Quién llama:** el traductor de la nave. Lleva 19 años llamando a la Tierra, es educado, se asusta fácil y nunca había visto una cara. No es malo, solo te toma la palabra.
- **Tono:** comedia con ternura, y algo de tensión cuando no te podés reír.
- **Nombre provisional:** *A Smile Means \_\_\_*. El espacio en blanco lo llenás vos, y en la tarjeta final sale con tu palabra.
- **En una frase, para el post:** “Teach an alien what your smile means. Then live with it.”

### El momento que se recuerda

Le dijiste que sonreír es hambre. Casi al final, la tripulación aprende tu palabra y te la quiere decir: cuarenta caras te sonríen a la vez. Con *Danger* te están apuntando, con *Friend* se vienen a vivir con vos, y con *Hungry* te están viendo a vos. No le devolvás la sonrisa.

### Por qué sí se siente que cambia

- **Tu palabra** decide a quién conocés: el chiste, Gorrum o Button.
- **Tu cara** decide si la nave actúa, y escoge el final.
- **El mismo gesto** arruina una partida y salva otra. Sonreírle a la tripulación es guerra, y sonreír después de corregir la palabra los hace amigos.

Las dos partidas de ejemplo de abajo tienen unas 23 líneas cada una, y solo comparten 9.

## El mapa de caminos

```mermaid
flowchart TD
  A["0 a 2 · Le enseñás tu signo y le ponés palabra"] -->|Danger| B["3A · El chiste de nueve años"]
  A -->|Friend| C["3B · Gorrum y su gorrito"]
  A -->|Hungry| D["3C · Button, el embajador trabado"]
  B --> P["4 · El pastel: una abuela hace tu signo"]
  C --> P
  D --> P
  P -->|sostenés la palabra| E["5A · Cuarenta caras te hacen el signo"]
  P -->|le decís la verdad| F["5B · Su planeta pide ver uno de verdad"]
  P -->|depende| G["5C · Él hace el signo y vos adivinás"]
  E -->|hacés el signo| H["Al pie de la letra"]
  E -->|te aguantás| I["Se van"]
  F -->|hacés el signo| J["Amigos"]
  F -->|no lo hacés| K["Vuelve a llamar"]
  G -->|hacés el signo| J
  G -->|no lo hacés| K
```

Si le colgás en cualquier momento, te deja un mensaje de voz y adiós Tierra. Ese es el quinto final.

Los 4 finales de la llamada se dicen de 12 maneras, según tu palabra y tu signo, y hay un quinto si le colgás. Contando si se te salió o no en la escena 3, salen **72 historias distintas**. Recorrí todas las combinaciones con un script: ninguna se queda sin respuesta y ningún audio sobra.

Aparte hay una salida que no es final: si la cámara no te puede leer, el traductor te lo dice y te pide que lo llamés con más luz.

## Las reglas del idioma

Hay **un solo signo por partida**. Así se entiende sin explicar nada, y todo lo que pasa se puede rastrear a algo que hiciste vos.

1. **Se enseña.** Te pide la sonrisa y le ponés una de tres palabras. Esa misma sonrisa le sirve a la app para saber cuánto sonreís vos.
2. **Se guarda.** Queda escrita arriba de la pantalla toda la llamada: `SMILE = DANGER`.
3. **Se vuelve contra vos.** Hay dos momentos donde tu cara cuenta: la escena 3 y el final. Siempre te avisa antes qué pasa si lo hacés.
4. **Se corrige.** En la escena del pastel podés sostener la palabra, decirle la verdad o decirle que depende.

### Si casi no gesticulás

Si no le das la sonrisa, el traductor nota otra cosa: “Your eyes closed. Both of them. You were gone.” Entonces **tu signo es el parpadeo**, y le ponés palabra igual. La diferencia es que aguantarse la risa se puede, y aguantarse un parpadeo casi no. Al que tiene cara de piedra también se le sale.

En las cuarenta caras, un solo parpadeo no basta para perder. Con el primero te avisa, “Careful. That was half a word”, y el segundo ya cuenta.

### Qué cuenta como hacer el signo

| Lo que se lee | Cuándo cuenta | Si está dudoso |
| --- | --- | --- |
| Sonrisa | La boca llega al 40% de la que diste cuando te la pidió, por 0.4 segundos | Pregunta |
| Parpadeo | Presage marca un parpadeo mientras cuenta tu cara | Pregunta |
| Ojos cerrados a propósito | 0.8 segundos cerrados, según los puntos de los párpados | Pregunta |
| Se fue tu cara de la cámara | Nunca cuenta como signo | Pregunta |

Los números son de arranque y criterio mío. Se ajustan con tu prueba de expresiones.

La sonrisa se mide con los puntos de la boca, comparada con el tamaño de tu cara. El “HAPPY” de Presage solo la confirma, porque dice qué tan seguro está, no qué tan grande es la sonrisa.

### Los latidos

El alien también te escucha el corazón, y nadie en la nave sabe qué es. La teoría favorita es que llevás adentro un baterista chiquito.

- **Qué hace:** desde ahí, las luces de la nave van al ritmo de tu pulso.
- **Qué no hace:** no decide nada ni insinúa que mentís. Un pulso que sube no prueba una mentira, y en el reto ya hay varios juegos que te descubren por el pulso.
- **Si no hay lectura:** el pulso tarda unos 12 segundos en salir. Si no sale, la escena se salta.

### Nunca castiga por una mala lectura

- **Si duda, pregunta:** “I’m not sure what I saw. Was that the sign?” Lo que contestés vale, sin discutir. Pregunta una vez por momento.
- **Si se equivoca, lo corregís:** en la escena 3 sale el botón **That wasn’t it** por 4 segundos. Él contesta “I’m sorry. I’m new at faces” y se borra.
- **Si no te puede ver, lo dice** y te pide luz. No inventa un final.
- **No perdés por no reírte.** En cada escena, aguantarse también tiene su chiste.

La app nunca dice qué sentís. Dice qué gesto vio, y el que inventa el significado sos vos.

## Cómo se ve

iPhone vertical, como cualquier videollamada. Tus puntos van en la esquina, donde iría tu video.

El boceto de las seis pantallas está en el [doc](https://claude.ai/artifact/XHRTaKpfZGS4DDiJQhEaQZ), que solo abre con la cuenta de David.

- **Él empieza sin saber mover la boca.** Está hecho de puntos y te copia desde el primer segundo, con retraso y mal. Solo le sale bien en el final de amigos.
- **Causa y efecto a la vista:** cuando se te sale el signo, tu cara y la palabra de arriba brillan al mismo tiempo. Así se entiende qué hizo la cámara, también en el video.
- **Los otros personajes son siluetas de puntos:** Gorrum es una mancha enorme con gorrito, Button es una bolita que hace reverencias. No hay que ilustrar nada.
- **Todo lleva subtítulos** y se puede jugar sin sonido, menos el final con los ojos cerrados.

## Dos partidas de principio a fin

### Partida 1: el chiste que sí funcionó (unos 3 minutos)

Ana contesta. El traductor ve que su cara se mueve y pregunta si es un arma: “It’s my face”. Le cuenta los ojos, le parecen pocos, y le pide el gesto de la boca. Ana sonríe. De mala gente, le dice que significa **Danger**.

Él le avisa que si lo hace suben los escudos. Y mientras tanto le quiere contar un chiste que la tripulación tardó nueve años en escribir. Ana se quiere aguantar, y se le sale en “they just keep walking”. Pantalla roja, escudos arriba, y él, dolido: “That was the joke.”

Le enseña el video de una abuela que le sonríe a un niño frente a un pastel encendido. Quiere ir a rescatarlos. Ana aprieta **No! She’s just happy.** Él se queda pensando: “That’s not the word you gave me.” Ana dice que estaba bromeando, y él cae: “So when I told the joke, and you did the sign... you were happy? It worked! The joke worked!”

Ya había mandado la palabra mala a su planeta, y para cambiarla necesitan ver una sonrisa nueva. Va él primero y se le cae un pedazo de cara. Ana se ríe. A él por fin le sale la sonrisa: “Oh. It works on the one doing it, too.”

**Final: amigos. A smile means: HAPPY.**

### Partida 2: la cena sos vos (menos de 3 minutos)

Carlos casi no gesticula. Cuando le preguntan si su cara es un arma, aprieta **Yes.** “It’s armed. Everybody act normal.” Le piden la sonrisa y no la da. El traductor le nota otra cosa: cerró los ojos, los dos, y se fue. Carlos le pone palabra a su parpadeo: **Hungry**.

Le presentan a Button, el más chiquito de la nave, que se ofreció de embajador. Preparó un saludo humano tradicional: una reverencia. Sigue agachado. Se quedó trabado. Carlos parpadea, porque todos parpadeamos. “You looked at Button, and you’re hungry. Button. Walk away slowly. ... No. Not into the kitchen.”

En el video, la abuela cierra los ojos frente al pastel, con el niño a la par. “Is she going to eat the small one?” Carlos aprieta **Yes. Every year.**

Entonces la tripulación aprende la palabra y se la quiere decir. Cuarenta caras le parpadean: “If you say it back, dinner is official. We bring the pot. You bring you.” Carlos aguanta con los ojos abiertos, y se le va uno. “Careful. That was half a word.” Se le va el otro.

“Don’t eat before we come. ... Actually, do. Eat a lot.”

**Final: al pie de la letra. A blink means: HUNGRY.**

## El guion escena por escena

Las líneas van en inglés porque las entregas en otro idioma no pueden ganar premio. Una partida dura entre 2:40 y 4:05, estimado a ritmo normal de voz. En todas las líneas dice “the sign”, para que el mismo audio sirva con la sonrisa y con el parpadeo.

### 0. Llamada entrante

El permiso de cámara es la llamada misma: **Unknown number. Very unknown. Wants to see your face.** Debajo dice:

> Teach an alien what your smile means. Then live with it.
>
> This app reads points on your face and your pulse while the call lasts. It saves no video, photos or sound. Both stay in memory and are erased when you hang up. It reads movement, not feelings, and it can be wrong.

Botones: **Answer**, **Play without camera** y **Not now**. Sin cámara se juega con un botón de sonrisa, y la pantalla dice que es simulado. Durante la llamada, el botón rojo siempre cuelga de verdad.

### 1. Contacto

> Hello? Is this Earth? ... Good. Stay there. Your face is moving. Is that a weapon?

| Apretás | Contesta |
| --- | --- |
| It’s my face. | It’s on the front. That’s where I would put a weapon. |
| Yes. | Thank you for being honest. *(a la tripulación)* It’s armed. Everybody act normal. |

> Hold your face still. I need to count your eyes.

Ahí mide tu cara en reposo por 4 segundos.

> Two. ... Is that all of them?

Si está oscuro: *It’s very dark on your planet. Is there a light you can turn on?*

### 2. Le enseñás tu signo

> Now. That thing humans do with the mouth. The corners go up. Show me.

| Tu cara | Contesta | Tu signo |
| --- | --- | --- |
| Sonríe | Oh. ... Like this? *(lo intenta y le sale al revés)* | Sonrisa |
| Dudosa | Was that the sign? It was quick. | El que digás |
| Quieta | No? That’s fine. We’ll find another one. Just look at me. ... There! Your eyes closed. Both of them. You were gone. ... Like this? *(cierra uno, después el otro)* | Parpadeo |

> What does it mean?

| Apretás | Contesta | Vas a |
| --- | --- | --- |
| Danger. | Danger. ... Thank you. I’m telling the whole ship. | 3A |
| Friend. | Friend. ... Already? I’m telling the whole ship. | 3B |
| Hungry. | Hungry. ... The poor thing. I’m telling the whole ship. | 3C |

Hasta escoger la palabra pasan unos 40 segundos. Lo de los 19 años viene después, cuando ya le respondiste y te toca cargar con eso:

> So that’s official now. I’ve been calling your planet for nineteen years, and you’re the first one to pick up. You speak for everyone. ... And up here, a face only ever means one thing.

### 3A. Danger: el chiste

> So if you do the sign, we raise the shields. Simple. ... While I have you. The crew wrote a joke for humans. It took nine years. Please don’t do the sign.
>
> Why did the human cross the road? ... We don’t know. We’ve watched for nine years. They get to the other side, and they just keep walking.

| Tu cara | Contesta | Queda en la nave |
| --- | --- | --- |
| Se te sale | *(gritando)* The sign! Shields! Shields up! ... *(dolido)* That was the joke. | Pantalla roja |
| Te aguantás | Nothing. No danger. ... Nine years. | Todo normal |

### 3B. Friend: Gorrum

> Careful with that one. Up here, if you’re somebody’s friend, you move in with them. ... This is Gorrum. Gorrum has eaten two moons. Do not do the sign at Gorrum.
>
> *(susurra)* He’s wearing a little hat. He heard there would be a human.

| Tu cara | Contesta | Queda en la nave |
| --- | --- | --- |
| Se te sale | You did the sign. At Gorrum. ... He’s crying. Nobody’s ever done that. ... He’s getting his things. | Gorrum con maleta |
| Te aguantás | Nothing. That was wise. ... He’s taking off the hat. | Gorrum sin gorrito |

### 3C. Hungry: Button

> Then we’ll be quick. ... This is Button. He’s the smallest one on the ship. He volunteered to be the ambassador. He is not food.
>
> He prepared a traditional human greeting. He’s bowing. ... He’s still bowing. ... *(susurra)* I think he’s stuck.

| Tu cara | Contesta | Queda en la nave |
| --- | --- | --- |
| Se te sale | The sign. You looked at Button, and you’re hungry. ... Button. Walk away slowly. ... No. Not into the kitchen. | Button escondido |
| Te aguantás | No sign. You’re not hungry. ... Button, you can stand up now. | Button de pie, orgulloso |

### 3D. Los latidos

Sale en las tres rutas, solo si ya hay lectura de pulso.

> Also. Something inside you is knocking. Our scientists have seventeen theories. ... One of them is a very small drummer.

| Apretás | Contesta |
| --- | --- |
| It’s my heart. | And it just does that? All day? ... Who told it to? |
| It’s the drummer. | *(gritando a la tripulación)* I knew it! Pay up, all of you! |

### 4. El pastel

> One more thing. We caught this on one of your channels. An old human, a small human, and a cake on fire. ... The old one is doing the sign.

| Tu palabra | Pregunta | Si la sostenés, apretás |
| --- | --- | --- |
| Danger | She’s saying danger. And there is fire. ... Should we come and get them? | Yes. Hurry. |
| Friend | She’s doing it at the fire. ... So the fire lives there now? | Yes. Old friends. |
| Hungry | And the small one is right there. ... Is she going to eat the small one? | Yes. Every year. |

Los otros dos botones son **No! She’s just happy.** y **It depends.** Si tu signo es el parpadeo, el primero dice **No! It means nothing.**

### 5A. Sostenés la palabra: las cuarenta caras

> Understood. ... I taught your word to the crew. All forty of them. They want to say it to you.

| Tu palabra | Dice |
| --- | --- |
| Danger | Forty faces, all saying danger. ... The weapons are listening too. If you say it back, it’s a war. So don’t. |
| Friend | Forty faces, all saying friend. ... If you say it back, it’s official, and they move in. They’re asking how many bathrooms you have. |
| Hungry | Forty faces, all saying hungry. ... They’re saying it to you. If you say it back, dinner is official. We bring the pot. You bring you. |

Y te lo pone difícil:

> *(susurra)* The one on the left is doing it upside down. He’s trying so hard.

Con parpadeo: *The one on the left can only close one eye. He’s trying so hard.* Al primer parpadeo avisa, *Careful. That was half a word.*, y al segundo ya cuenta.

| Tu palabra | Se te sale: al pie de la letra | Te aguantás: se van |
| --- | --- | --- |
| Danger | You said it back. ... You gave us one word, and we believed you. ... Goodbye, human. | You didn’t say it. ... Weapons down. ... We’ll leave a note on your planet, for the others. It says: lovely people. Do not amuse. |
| Friend | You said it back! It’s official! ... We land at six. Forty of us. Gorrum sleeps in the middle. | You didn’t say it back. ... That’s all right. Forty is a lot. ... *(a los demás)* The human is shy. Unpack. |
| Hungry | You said it back. Wonderful. We’ll be there by dinner. Don’t eat before we come. ... Actually, do. Eat a lot. | You didn’t say it back. ... I’ll tell them you’re full. ... *(susurra)* Stay inside for a while. |

### 5B. Le decís la verdad: la prueba

Con sonrisa: *Happy. ... That’s not the word you gave me.* Con parpadeo: *Nothing? You all do it. All day. And it means nothing? ... That’s not what you told me.*

| Apretás | Contesta |
| --- | --- |
| I was joking. | A joke. So you say one thing, you mean another, and nobody gets hurt? ... That’s advanced. |
| I was nervous. | Me too. I have three hearts. All three wanted to hang up. |

Si tu signo es la sonrisa, entiende lo que pasó en la escena 3:

| Antes | Dice |
| --- | --- |
| Te reíste del chiste | So when I told the joke, and you did the sign... you were happy? ... *(gritando)* It worked! The joke worked! |
| Le sonreíste a Gorrum | So when you did it at Gorrum, you were just happy to see him. ... *(gritando)* Gorrum! Keep the hat on! |
| Le sonreíste a Button | So when you did it at Button, you were happy. ... Button. You can come out now. |
| Te aguantaste | So all this time, we’ve been afraid of you being happy. ... I’m sorry about that. |

**Con sonrisa:**

> There’s a problem. I already sent the first word home. To change it, they need to see a new one. Not like the one I asked for. One that just happens. ... I’ll go first. ... How is it? I think part of it fell off.

**Con parpadeo:**

> There’s a problem. I already told home it’s a word. They’re very excited. ... So let’s make it one. Close your eyes, and keep them closed. Nobody on my ship would do that in front of a stranger.

| Tu cara | Contesta | Final |
| --- | --- | --- |
| Sonríe | There it is. ... Oh. It works on the one doing it, too. ... Nobody ever put that in a broadcast. | Amigos |
| Cierra los ojos | You’re still doing it. I could have done anything. ... I just stayed here. ... Trust. I’m writing down: trust. ... You can open them. | Amigos. Cuando los abrís, el que tiene los ojos cerrados es él |
| No lo hace | Nothing yet? That’s all right. It’s a big word. ... I’ll tell them it’s still loading. I’ll call you tomorrow. ... How long is a tomorrow? | Vuelve a llamar |

### 5C. Le decís que depende: al revés

> It depends. ... One face, more than one meaning. ... On what?

| Apretás | Contesta |
| --- | --- |
| On who’s doing it. | So I’d have to know you first. That’s so much slower. ... I like it. |
| On everything. | Oh no. |

> Then let me try. I’ll do the sign, and you tell me what I mean.

| Apretás | Contesta |
| --- | --- |
| You’re friendly. | I was going for friendly. I’ve been practising while we talked. |
| You’re hungry. | I did skip lunch for this call. ... You’re very good. |
| You’re lonely. | ... Nineteen years. ... You got all that from one sign? |

> Your turn. Do it once, however you want. I won’t write it down.

| Tu cara | Contesta | Final |
| --- | --- | --- |
| Hace el signo, y en la escena 3 se te había salido | You did that one before. And it was a different one. Same face. ... It really does depend. ... Good call, Earth. | Amigos |
| Hace el signo por primera vez | I don’t know the word for that one. ... But I know it was for me. ... Good call, Earth. | Amigos |
| No lo hace | I can’t tell what that one was. ... I really can’t tell. One word took us a whole call. How many do you have? ... I’m going to have to call back. Please pick up. | Vuelve a llamar |

### Si le colgás: el quinto final

El botón rojo cuelga de verdad: apaga la cámara y borra todo. Pero te cae un mensaje de voz.

| Colgás | El mensaje de voz |
| --- | --- |
| Antes de ponerle palabra a tu gesto | Hello. It’s the translator. You hung up. ... Nineteen years. ... The crew has decided that hanging up is also a word. ... Goodbye, Earth. |
| Después | Hello. It’s the translator. We got cut off. I told them it was the signal. ... I don’t think they believed me. ... If you see a bright light, that’s us. Sorry. |

La Tierra, hecha de puntos, desaparece. La tarjeta dice **EARTH: GONE**.

**Not now**, en la pantalla de entrada, no castiga. Ahí estás decidiendo si das permiso de cámara, y eso no se presiona.

### Cuando no está seguro

> I’m not sure what I saw. Was that the sign?

Si decís que sí: *Thank you. I’m new at faces.* Si decís que no: *Then it wasn’t. You’d know.* Si del todo no te puede ver: *I can’t see you well enough today. That’s my window, not your face. ... Find a light, and call me back.*

## Qué falta y horario

El reto cierra el **lunes 28 a la 1:59 AM** de El Salvador. Para llegar tranquilo, el sí a la app tendría que salir el sábado 26 antes de las 10 AM.

| Cuándo | Claude | Vos |
| --- | --- | --- |
| Tu sí, a más tardar sáb 26, 10 AM | Arranca la app con voz temporal del iPhone | Sacar la key de Presage y correr la prueba de expresiones |
| Sáb 26, hasta las 3 PM | Primera versión jugable: escenas 1 a 3 | Compilarla y pegar errores |
| Sáb 26, 3 PM: decisión | Si lee tu sonrisa o tu parpadeo, seguimos | Si no lee ninguno, paramos |
| Sáb 26, tarde | El resto de escenas y finales, y el script de voces | Escoger la voz y generar los audios |
| Sáb 26, 9 PM | Ajusta lo que no dio risa | Que la jueguen 2 adultos sin explicarles nada |
| Dom 27, mediodía | README y borrador del post | Probar la versión final |
| Dom 27, 1 a 5 PM | Guion y subtítulos del video | Grabarte jugando dos partidas |
| Dom 27, 8 PM | Revisa que el repo no lleve keys y que el post cumpla | Hacer público el repo y publicar |

El domingo también cierra la inscripción de FrontierOR, a las 10:59 PM.

### Lo que hace falta de tu lado

- [ ] Key de Presage
- [ ] Resultado de la prueba de expresiones
- [ ] ElevenLabs en Starter o más alto antes de generar voces, por la licencia
- [ ] Luz de frente y algo donde apoyar el iPhone
- [ ] Dos adultos que la jueguen sin saber de qué va

### Las voces

Son 82 líneas y unos 7,100 caracteres, todas del traductor. Los demás personajes hacen ruidos, y esos salen por código. Texto para crear la voz en Voice Design, sin clonar a nadie:

```
A small, polite alien translator who learned English from television. Androgynous, light, slightly breathy voice. Careful, precise diction with tiny pauses, as if checking each word. Easily startled, dry without knowing it, warm underneath. Conversational pace, close to the microphone.
```

### Lo que todavía no sé

- **Si da risa.** Todo depende de que se te salga la sonrisa, y eso solo lo dice alguien jugándolo. Por eso aguantarse también tiene su chiste.
- **Si Presage nota sonrisas chiquitas.** Otras entregas del reto usan la sonrisa como control y les funciona, pero con sonrisas a propósito.
- **Si los puntos de tu cara salen del teléfono.** Presage dice que sus reportes no llevan video y que se pueden apagar, pero de los puntos no dice nada. Hay que aclararlo antes de escribir la sección de datos del post.

### Qué ya existe parecido

La más cercana que vi en el reto son unas historias de audio que se juegan con el cuerpo: ahí sonreír o cerrar los ojos escoge el camino. La diferencia es que ahí el gesto ya trae su significado, y aquí se lo ponés vos y te toca vivir con eso. Fuera del reto, hay un juego de hablar con aliens por emojis, sin cámara. La lista de entregas que pude leer está incompleta y llega al 24 de diciembre.

No se vende como juego de no reírse ni de descubrirte por el pulso, porque de esos ya hay en el reto, como [Poker Face](https://dev.to/muazashraf/poker-face-ai-detective-a-game-where-your-heartbeat-can-get-you-caught-4g81). Se vende como una llamada entre dos especies donde el idioma lo ponés vos.

### Qué se corta primero si nos atrasamos

1. Los latidos. El juego funciona completo sin ellos.
2. La animación de Gorrum y de Button. Quedan quietos.
3. La boca del traductor moviéndose con la voz.
4. La escena 5C, con todo y el botón **It depends.**

No se cortan: ponerle palabra a tu gesto, que se te salga, las cuarenta caras y el final de amigos.

### El video y el post

Los primeros 10 segundos van directo a la consecuencia, sin logo ni presentación:

1. Escogés **Danger**. “I’m telling the whole ship.”
2. Se te sale la risa con el chiste, con tu cara y la pantalla a la vista.
3. Pantalla roja: “The sign! Shields!”
4. Título: *A Smile Means \_\_\_*

Todo lo que salga en el video tiene que ser lectura real. El reto también anima a adjuntar la sesión de Claude Code en el post. Es opcional, y hay que revisarla antes por si lleva keys.

## Fuentes

Leídas el 25 de diciembre de 2026. Varias páginas de DEV salieron en copia guardada de entre el 19 y el 25.

- [Página del reto](https://dev.to/challenges/presage-2026-12-09) y [reglas](https://dev.to/page/presage-2026-12-09-contest-rules)
- [Ganadores de la ronda 1](https://dev.to/devteam/congrats-to-the-presage-smartspectra-sdk-challenge-winners-563b)
- Presage: [métricas en Swift](https://presagetech.com/docs/smartspectra-sdk/swift/metrics.md), [tipos de datos](https://presagetech.com/docs/smartspectra-sdk/data-types.md), [límites](https://presagetech.com/docs/smartspectra-sdk/model-cards-and-limitations.md) y [reportes y privacidad](https://presagetech.com/docs/smartspectra-sdk/telemetry-and-privacy.md)
- Cómo leen otros la sonrisa: [prueba de expresiones](https://dev.to/kakeroth/my-webcam-thought-my-raised-eyebrows-were-neutral-so-i-taught-it-my-face-now-my-typed-words-3a96), [lector sin manos](https://dev.to/shanye/blink-to-turn-smile-to-pause-a-hands-free-reader-on-smartspectra-39a6) y [juego de la ronda 1](https://dev.to/osodotsol/i-built-a-game-where-smiling-saves-you-until-the-teacher-catches-you-1n82)
- Cómo leen otros los ojos cerrados: [foto con los ojos abiertos](https://dev.to/soumyadeepdey/close-your-eyes-to-take-a-photo-with-your-eyes-open-3536), que usa los puntos de los párpados sostenidos 0.65 segundos
- Parecidos: [historias de audio con el cuerpo](https://dev.to/malbolged/i-built-audio-stories-you-play-with-your-body-turn-toward-a-sound-hold-your-breath-close-your-3fl8) y [Talk to Aliens: Emoji](https://plotcraft.itch.io/talk-to-aliens-emoji/devlog/951854/talk-to-aliens-emoji-first-devlog)
- Licencia y créditos de ElevenLabs: están en [el plan anterior](https://claude.ai/artifact/Kg8JWAHf9ktbpuFTVt3X2r)
