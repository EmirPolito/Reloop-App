# Arquitectura de ReLoop

Guía para quien llega al proyecto. La puesta en marcha está en el [README](../README.md); la configuración de Firebase y Cloudinary, en [configuracion-firebase-cloudinary.md](configuracion-firebase-cloudinary.md); las notificaciones, en [notificaciones.md](notificaciones.md). Los ADR de `docs/adr/` explican decisiones anteriores y usan los nombres de archivo de entonces.

## Capas y dependencias

```mermaid
flowchart TD
  app["src/app (rutas y layouts)"] --> features["src/features (dominios)"]
  app --> components
  features --> components["src/components (interfaz compartida)"]
  features --> base["lib · hooks · utils · constants · types"]
  components --> base
  features --> lib["lib: Firebase y Cloudinary"]
```

Reglas de importación:

1. `src/app` solo declara rutas: lee parámetros y monta una pantalla de una feature.
2. `components`, `constants`, `hooks`, `lib`, `types` y `utils` **no importan features**.
3. Una feature puede usar a otra (por ejemplo, `chats` usa `marketplace`), pero sin ciclos. Hoy no hay ninguno.
4. Solo los repositorios (`repositorioX.ts`) hablan con Firestore desde una feature; las pantallas usan hooks y proveedores. Las excepciones actuales son pocas y de infraestructura de sesión (`features/auth/logica/servicioAuth.ts`, `features/perfil/logica/eliminarCuenta.ts`, `features/notificaciones/push/servicioPush.ts`).
5. Se usa `@/` entre carpetas lejanas y ruta relativa dentro de la misma feature.

## Carpetas

| Carpeta | Responsabilidad |
|---|---|
| `src/app` | Rutas de Expo Router. Los nombres de archivo son parte de las URL y de los enlaces profundos: no se traducen. |
| `src/components` | Interfaz usada por varias features: `ui/` (texto, botones, cristal, neblina...), `iconos/`, `tema/` (modo claro y oscuro, estilos comunes). |
| `src/constants` | Medidas, curvas de animación, iconos y categorías visuales, avatares orbe. |
| `src/features/<dominio>` | Todo lo de un dominio: pantallas, secciones, piezas, hooks, repositorio, reglas y tipos. |
| `src/hooks` | Hooks genéricos. |
| `src/lib` | Integraciones e infraestructura: Firebase, Cloudinary, lotes de Firestore, imágenes, suscripciones compartidas. |
| `src/types` | Tipos que usan varias capas. |
| `src/utils` | Funciones puras sin lógica de negocio (fechas, precios, validaciones, alertas). |
| `functions` | Cloud Functions (envío de push). Es un paquete aparte, con sus propias dependencias. |
| `tests` | Lógica pura, push y reglas de Firestore. |
| `tools` | Base de tsconfig que corrige falsos errores del editor (ver su README). |

La barra de navegación vive en `src/features/navigation/barra` porque depende de las rutas y de la sesión.

## Nombres

Archivos en español; las APIs de React, Expo y Firebase y los términos habituales (`Sheet`, `Provider`) no se traducen. Los identificadores del código (funciones, tipos y campos de Firestore) no se renombraron: cambiar los campos exigiría migrar datos.

| Qué | Forma | Ejemplo |
|---|---|---|
| Pantalla | `PantallaX.tsx` | `PantallaDetallePublicacion.tsx` |
| Componente | `PascalCase.tsx` | `AvatarUsuario.tsx` |
| Sección de una pantalla | `N-nombre.tsx` | `2-lista.tsx` |
| Proveedor | `ProveedorX.tsx` | `ProveedorPublicaciones.tsx` |
| Hook | `useX.ts` | `useDatosPublicaciones.ts` |
| Acceso a datos | `repositorioX.ts` | `repositorioPublicaciones.ts` |
| Conversión de documentos | `mapeoX.ts` | `mapeoNotificaciones.ts` |
| Reglas puras | `reglasX.ts` | `reglasBorrador.ts` |
| Tipos y estilos de la feature | `tipos.ts`, `estilos.ts` | |

**Numeración.** Cuando una pantalla se divide en secciones visibles, viven en la raíz de la feature numeradas de arriba abajo (`1-cabecera`, `2-lista`), junto a `PantallaX.tsx`. Las piezas auxiliares van en `components/`; hooks, repositorios y tipos no se numeran. Si una feature tiene varias pantallas con secciones, cada una va en su carpeta (`chats/conversacion/`, `chats/buscar/`). No se crean secciones artificiales: `auth` y `pedidos` no las tienen porque sus pantallas no se dividen así.

**Lógica aparte.** En la raíz de la feature solo queda lo que se ve (pantallas, secciones y piezas de interfaz). Lo que no dibuja nada (repositorios, mapeadores, reglas, tipos, formatos y los `ProveedorX.tsx`) va en `logica/`; los hooks, en `hooks/`. Se quedan en la raíz el `index.ts`, si lo tiene, y el archivo de estilos de las secciones (`estilos.ts`), para verlo junto a ellas.

## Flujo de datos y estado

`SessionProviders` (`features/session/logica/ProveedoresSesion.tsx`) monta, con `key={uid}`, los proveedores de la sesión: perfil, publicaciones, chats, notificaciones, borradores, mapa y avisos. Al cerrar sesión se desmontan y se cancelan sus suscripciones.

```
Firestore ──onSnapshot──▶ repositorio ──mapeo──▶ proveedor o hook ──▶ pantalla
pantalla ──acción──▶ hook o proveedor ──▶ repositorio ──▶ Firestore (reglas)
```

No hay Redux ni otra librería de estado: contextos por dominio, separando estado y acciones para no redibujar de más.

## Integraciones

- **Firebase Authentication y Firestore** (`src/lib/firebase.ts`). La seguridad está en `firestore.rules`; los índices, en `firestore.indexes.json`.
- **Cloudinary** (`src/lib/cloudinary.ts`): subida sin firma; las fotos se reducen antes.
- **Push**: `functions/` y `features/notificaciones/push` (ver [notificaciones.md](notificaciones.md)).
- **Mapa**: MapLibre dentro de un WebView con una maqueta 3D propia (`features/mapa`).
- **Estilos**: Uniwind (clases de Tailwind) y `StyleSheet`.

## Variables de entorno

Se copian de `.env.example` a `.env` (que no se sube al repositorio). Todo `EXPO_PUBLIC_*` queda dentro de la app: nunca van ahí claves secretas.

| Variable | Para qué |
|---|---|
| `EXPO_PUBLIC_FIREBASE_*` | Proyecto de Firebase. |
| `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`, `..._UPLOAD_PRESET` | Subida de fotos. |
| `EXPO_PUBLIC_FIREBASE_EMULATOR_HOST` | Usar los emuladores. |
| `EXPO_PUBLIC_MAPA_ZONA_PRUEBA`, `EXPO_PUBLIC_MAPA_SIMULACION` | Solo desarrollo del mapa. |

## Desarrollo, pruebas, compilación y despliegue

| Tarea | Comando |
|---|---|
| Servidor de desarrollo | `npx expo start` |
| Tipos y lint | `npm run typecheck`, `npm run lint` |
| Pruebas | `npm run test:domain`, `npm run test:rules` (necesita Java) |
| APK de prueba | `npm run build:apk` |
| Publicar reglas e índices | `npx firebase-tools deploy --only firestore` |
| Publicar la función de push | `npx firebase-tools deploy --only functions` |

## Decisiones y deuda conocida

- Se conservó la estructura por features: ya separaba bien los dominios. Los cambios fueron nombres, ubicación de lo compartido y código sin uso.
- `components/` no puede depender de features: por eso el tema, el texto, los iconos y el cristal salieron de `features/shared`, `busqueda`, `home` y `perfil`.
- Pendiente: dividir los archivos más grandes (`components/estilosAuth.tsx`, `iconosApp.tsx`, `estilosApp.ts`, `PedidoChat.tsx`, `EfectoEntrada.tsx`). Se dejó fuera para no arriesgar el diseño sin pruebas visuales en teléfono.
- Pendiente: `nativewind` está en `package.json` pero nada lo importa (los estilos los resuelve Uniwind).
- Pendiente: en web, la pantalla de perfil registra `styleq: tailwind typeof undefined`. Ya ocurría antes de esta reorganización.
