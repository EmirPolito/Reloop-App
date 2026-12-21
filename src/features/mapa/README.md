# Mapa del campus (UTSV)

Mapa interactivo en tiempo real, exclusivo para miembros de la Universidad Tecnológica del
Sureste de Veracruz. Solo en iPhone y Android, con MapLibre dentro de una WebView (`logica/paginaMapa.ts`) y el
estilo gratuito de OpenFreeMap (datos de OpenStreetMap, sin clave de API). Funciona en Expo Go. En la web no existe:
`components/VistaMapa.tsx` es un stub y la pantalla avisa.

## Tres cosas distintas

| Qué                                  | Dónde vive                                 | Quién la cambia                                           |
| ------------------------------------ | ------------------------------------------ | --------------------------------------------------------- |
| Ser **miembro UTSV**                 | `miembrosUtsv/{uid}` (solo lectura propia) | un administrador, desde la consola de Firebase            |
| **Consentimiento** y **visibilidad** | `usuarios/{uid}/mapa/config` (privado)     | la persona: la intro del mapa y el interruptor del perfil |
| **Permiso del sistema**              | iPhone/Android                             | la persona, en el diálogo o en Ajustes                    |

El mapa se abre desde el nav; su icono sale solo a miembros. Sin consentimiento se ve
la intro (`1-intro-ubicacion.tsx`); con consentimiento pero sin permiso, `2-permiso.tsx`; con todo,
`3-mapa.tsx`. El interruptor "Aparecer en el mapa" del perfil solo existe después de
haber aceptado una vez; apagarlo borra tu posición y deja de rastrearte.

## Datos y privacidad

- `ubicaciones/{uid}`: una sola posición (sin historial), redondeada a ~1 m, con `actualizadaEn`
  y `expiraEn` (2 min). Existe solo mientras la persona es visible, la app está abierta y está
  dentro del campus; se borra al ocultarse, ir a segundo plano o salir del campus. La leen
  únicamente los miembros. **Configura una política TTL** de Firestore sobre `expiraEn` en las
  colecciones `ubicaciones` y `posiciones` (grupo de colección) para limpiar lo que quede por
  un cierre brusco.
- Solo se publica la posición de quien vende algo que se entrega en persona (`seEntregaEnCampus`:
  todo menos servicios) y eligió mostrarlo. Las publicaciones empiezan apagadas: se encienden en la
  tarjeta "¿Qué quieres mostrar?" al entrar al mapa, y la elección se guarda en el teléfono
  (`ocultosSegun`). Quien solo compra la publica únicamente mientras un vendedor debe
  responderle, y la app solo se la dibuja a ese vendedor.
- `encuentros/{id}`: solicitud comprador → vendedor (`pendiente`, `aceptado`, `rechazado`,
  `cancelado`, `finalizado`) con el **punto de encuentro**, nunca la posición de nadie. Solo los
  dos participantes lo leen y solo cambian `estado`. Los terminados se borran a los pocos segundos.
- `encuentros/{id}/posiciones/{uid}`: posición compartida **solo mientras el encuentro está
  aceptado**, independiente de la visibilidad general. Se borra al terminar o cancelar.
- Nada de coordenadas en `usuarios/{uid}` (perfil público).
- Las reglas (`firestore.rules`) validan en servidor: miembros, consentimiento, caja del campus
  (`CAMPUS_CAJA` debe coincidir), hora del servidor, caducidad ≤ 5 min y quién puede cada
  transición. La app afina con el polígono exacto del campus (OSM, way 283748899) + 100 m.

## Distancias

- Ruta dentro del campus: `logica/rutaCampus.ts`, por los andadores de `CAMINOS` (`logica/maqueta.ts`) y sin cruzar
  edificios; se calcula en el teléfono y no envía nada.
- Línea recta: haversine (`logica/geometria.ts`).
- Ruta a pie fuera del campus: servicio gratuito `routing.openstreetmap.de/routed-foot` (solo viajan las dos
  coordenadas). Como ajusta cada punto a la calle más cercana, `logica/ruta.ts` une los puntos reales
  con la ruta y suma esos tramos; si el servicio falla se usa la recta y la interfaz dice "aprox.".
- Una lectura de GPS con precisión peor a 80 m no se publica.

## Batería

Un solo seguimiento (`useRastreo`): precisión equilibrada y 10 m de filtro en el mapa; alta
precisión solo durante un encuentro aceptado. Se publica como máximo cada 10 s al moverse (4 s en
encuentro) y se renueva cada 45 s (20 s en encuentro) si estás quieto. Solo en primer plano.

## Archivos

- `logica/ProveedorMapa.tsx`: membresía, consentimiento, permiso, rastreo y encuentros de la sesión.
- `hooks/`: `useRastreo`, `usePermisoUbicacion`, `useUbicacionesCampus`, `useRuta`, `useAccionesEncuentro`…
- `logica/repositorioMapa.ts`, `logica/repositorioEncuentros.ts`: Firestore. `logica/reglasMapa.ts`, `logica/campus.ts`,
  `logica/geometria.ts`, `logica/ruta.ts`: lógica pura con pruebas en `tests/domain.test.ts`.
- `PantallaMapa.tsx` decide qué se ve; `1-intro-ubicacion.tsx`, `2-permiso.tsx` y `3-mapa.tsx` son lo que puede
  mostrar, en ese orden. `components/` tiene el resto de la interfaz (`VistaMapa`, las simulaciones, `IconoMapa`…).
- La cámara me sigue (`seguir` en `logica/paginaMapa.ts`): con alguien a quien ir, yo abajo y el camino hacia el
  frente; mover el mapa la suelta y el botón de ubicarme la regresa. El mapa es plano, no se inclina.
- Estilo gris claro con calles blancas (`estiloCampus.ts`): las calles son las de OpenStreetMap y el campus está calcado
  de la foto satelital, en metros (`logica/maqueta.ts`; `logica/geoCampus.ts` lo pasa a coordenadas). La intro de
  ubicación sale la primera vez y después solo si se apaga el interruptor del perfil. Los vendedores que se
  taparían se agrupan con un contador.
