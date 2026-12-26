# Contexto para Claude

Juego de iPhone para el Presage SmartSpectra SDK Challenge, ronda 2. Leé `README.md` y `docs/decisiones.md` antes de tocar algo.

- Hablale a David en español salvadoreño, directo. Las líneas del juego y lo que se entrega van en inglés.
- La app del juego no se ha empezado. No la armés hasta que David lo pida. Primero van las pruebas de Presage.
- `guion/guion.json` es la fuente del guion. Si cambia, corré `python3 guion/revisar_guion.py` y actualizá `docs/guion-y-diseno.md`.
- Las keys van en `prueba-presage/Config/Secrets.xcconfig`, que git ignora. Nunca en un commit.
- No inventés nombres del SDK. La documentación está en https://presagetech.com/docs/smartspectra-sdk/llms.txt
- El juego dice qué gesto vio, nunca qué siente la persona ni si miente.
- No hacer público el repo ni publicar el post sin el sí de David.
