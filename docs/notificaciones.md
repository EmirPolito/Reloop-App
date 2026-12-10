# Notificaciones

## Cómo viaja un aviso

```mermaid
sequenceDiagram
  participant A as App de quien actúa
  participant F as Firestore
  participant C as Cloud Function enviarPush
  participant E as Servicio push de Expo
  participant B as Teléfono de quien recibe
  A->>F: hace la acción (seguir, escribir, reseñar...)
  A->>F: usuarios/{destino}/notificaciones/{id}
  Note over F: las reglas exigen que el hecho exista
  F-->>B: app abierta: campana y banner
  F->>C: documento escrito
  C->>E: un mensaje por teléfono registrado
  E->>B: FCM (Android) o APNs (iOS)
```

## Eventos

| Tipo | Cuándo | Al tocarla |
|---|---|---|
| `seguidor` | Alguien te sigue | Su perfil |
| `mensaje` | Mensaje, foto, tarjeta, pedido, respuesta a un pedido o petición de calificación | El chat |
| `resena` | Quien te compró calificó tu publicación | La publicación |
| `encuentro`, `encuentroAceptado`, `encuentroRechazado`, `encuentroCancelado` | Encuentros del mapa | El mapa |
| `favorito`, `comentario` | La app ya no los genera (`favorito` ni se muestra) | La publicación |

Sin aviso todavía: publicaciones nuevas de a quien sigues, Premium (se concede desde la consola), reportes y cambios de cuenta o seguridad.

## Contra duplicados

- **Id fijo** por persona y motivo: repetir la acción renueva el documento en vez de crear otro.
- **Llegadas** (`llegadasNuevas`): solo cuenta lo nuevo o renovado; marcar como leída o que Firestore lo reentregue no anuncia nada.
- **Anunciadas** (`anunciadas.ts`): el teléfono recuerda qué banners ya mostró, así abrir la app no repite los de ayer.
- **Push**: no se manda al marcar como leída ni al borrar; lo que no es mensaje no vuelve a sonar en una hora; cada evento de la función se envía una vez (`pushEnviados`); con la app abierta no sale la notificación del sistema.
- Nadie se avisa a sí mismo (app y reglas).

## Seguridad

- Las reglas solo aceptan un aviso si existe lo que lo origina: el seguimiento, el chat entre ambos, la publicación o reseña, o el encuentro.
- `usuarios/{uid}/dispositivos/{token}`: solo su dueña lo lee y escribe. Quien envía es la función.
- Al cerrar sesión o eliminar la cuenta se borra el token; si el mismo teléfono entra con otra cuenta, la función `dispositivoUnico` lo quita de la anterior.
- `pushEnviados` no tiene reglas: la app no puede leerlo ni escribirlo.

## Preferencias

Se activa o desactiva desde los ajustes del sistema. No hay preferencias por tipo dentro de la app.

## Puesta en producción (pendiente, la hace una persona)

El código está listo pero **el push no está desplegado**. En este orden:

1. Publicar reglas e índices: `npx firebase-tools deploy --only firestore`. **Antes de usar esta versión de la app**: con las reglas anteriores se rechazan los avisos de reseña y de encuentro.
2. Pasar el proyecto de Firebase al plan Blaze (lo exigen las Cloud Functions).
3. `cd functions && npm install`, y `npx firebase-tools deploy --only functions`. Si la base de datos no está en una región de EE. UU., indicar la región en las funciones.
4. En Firestore, crear la política TTL sobre `pushEnviados.expiraEn`.
5. Android: registrar la app `com.jamingarciadev.reloop` en Firebase, añadir `google-services.json` (en `app.json`, `android.googleServicesFile`) y subir la clave de cuenta de servicio de FCM V1 a EAS (`eas credentials`).
6. iOS: cuenta de Apple Developer y clave APNs en EAS.
7. Compilar con EAS (`development` o `preview`). **Expo Go no recibe push**: ahí la app sigue funcionando con los avisos internos.

Después de desplegar, comprobar en un teléfono real: app en segundo plano, cerrada, y tocar cada tipo.

Las apps con una versión anterior no mandan `encuentroId`, así que sus avisos de encuentro dejan de crearse al publicar las reglas nuevas.
