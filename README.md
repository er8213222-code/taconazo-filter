# TACONAZO

Experiencia web móvil de realidad aumentada para transformar el rostro en el personaje Taconazo.

## Estado actual

Esta primera versión incluye:
- Interfaz adaptable a teléfonos.
- Activación de cámara frontal y cambio a cámara trasera.
- Seguimiento facial en tiempo real con MediaPipe Face Landmarker.
- Indicadores de detección y guía visual de puntos faciales.

## Probar localmente

La cámara requiere un contexto seguro (HTTPS o localhost). Puedes publicar el sitio con GitHub Pages o usar un servidor local.

## Próximas etapas

1. Preparar un modelo 3D fiel al personaje (frente, perfiles y parte trasera).
2. Integrar el modelo 3D y ajustar la pose con la matriz facial.
3. Añadir expresiones faciales y sincronización de boca.
4. Extender la transformación al cuello y al cuerpo.

> El seguimiento facial ya es un prototipo funcional; la máscara 3D todavía no está integrada.