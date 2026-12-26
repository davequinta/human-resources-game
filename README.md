# A Smile Means ___

Juego de iPhone para el [Presage SmartSpectra SDK Challenge, ronda 2](https://dev.to/challenges/presage-2026-12-09).

Te videollama un alien. Le enseñás qué significa tu sonrisa (Friend, Danger o Hungry), y después esa regla te mete en problemas cuando se te sale.

> You are humanity's first contact with alien life. Unfortunately, your face has its own agenda.

**Cierre:** domingo 27 de diciembre de 2026, 11:59 PM hora del Pacífico. En El Salvador es el lunes 28 a la 1:59 AM.

## Cómo va

- [x] Guion versión 2, con reglas, rutas y finales
- [ ] **Sigue:** correr la prueba de Presage en un iPhone real
- [ ] La app del juego. No se ha empezado
- [ ] Voces, video y post

## Qué hay aquí

| Carpeta | Qué es |
| --- | --- |
| [`docs/guion-y-diseno.md`](docs/guion-y-diseno.md) | La historia, las reglas, el guion escena por escena, el horario y las fuentes |
| [`docs/decisiones.md`](docs/decisiones.md) | Qué se decidió, por qué, y qué se descartó |
| [`docs/pruebas.md`](docs/pruebas.md) | Qué hay que comprobar de Presage y dónde anotar los resultados |
| [`guion/`](guion) | El guion como datos (`guion.json`) y un script que recorre todos los caminos |
| [`prueba-presage/`](prueba-presage) | App chica para medir si Presage lee bien tu cara. Se abre en Xcode |

## Empezar

1. Abrí `prueba-presage/BeatBid.xcodeproj` y seguí [`prueba-presage/LEEME.md`](prueba-presage/LEEME.md).
2. Corré **Probar expresiones** y anotá el resultado en `docs/pruebas.md`.

Para revisar el guion después de cambiarlo:

```
python3 guion/revisar_guion.py
```

## Antes de hacerlo público

El reto pide repo público al entregar.

- Que ninguna key esté en los archivos ni en el historial.
- Decidir si `docs/decisiones.md` y el horario se quedan. Son notas internas, y lo que se borra después sigue en el historial.
- Un README en inglés, con instrucciones para correrlo.
