# Perfil

El perfil propio (pestaña **Perfil**), el perfil de otra persona, editar perfil y la lista de seguidores.

Las rutas que lo muestran:

- **Perfil propio:** `src/app/(app)/(tabs)/profile.tsx`.
- **Perfil público:** `src/app/(app)/user/[id].tsx`.
- **Editar perfil:** `src/app/(app)/editar-perfil.tsx`.
- **Seguidores:** `src/app/(app)/seguidores/[id].tsx`.

## Dónde está cada cosa

Las dos pantallas usan la misma vista, `VistaPerfil.tsx`. Los archivos numerados siguen el orden de esa vista, de arriba hacia abajo.

| Archivo                     | Qué tiene                                                                                                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PantallaPerfil.tsx`        | El perfil propio: tus datos, Premium y los ajustes al final.                                                                                                              |
| `PantallaPerfilPublico.tsx` | El perfil de otra persona: Mensaje, Seguir y reportar.                                                                                                                    |
| `VistaPerfil.tsx`           | El archivo que junta todo: el scroll y las animaciones que lo siguen. **Empieza por aquí.**                                                                               |
| `1-portada.tsx`             | La imagen de fondo difuminada de arriba (el fondo elegido en Editar perfil).                                                                                              |
| `2-barra-superior.tsx`      | Lo fijo de arriba: el header sólido que baja al hacer scroll y los botones.                                                                                               |
| `3-informacion.tsx`         | Avatar, nombre, descripción, píldoras de estadísticas, fotos de seguidores y seguidos, y acciones.                                                                        |
| `4-publicaciones.tsx`       | Solo las publicaciones (sin pestañas): la tarjeta grande (con insignia y 4 o más) y debajo las publicaciones de dos en dos, del tamaño de home.                           |
| `5-ajustes.tsx`             | Los ajustes al final del perfil propio: editar perfil, correo, contraseña, notificaciones, modo oscuro, legal, universidad y cerrar sesión.                               |
| `components/`               | Piezas de esas partes, como `TarjetaVendedor` (la tarjeta grande, que también usa el inicio), `ListaPublicaciones`, `FilaAjuste`, `TogglesAnimados` y `SheetUniversidad`. |
| `editar/`                   | Editar perfil y sus drawers: foto, avatar, fondo, textos y diseño de la tarjeta.                                                                                          |
| `seguidores/`               | La lista de seguidores y seguidos.                                                                                                                                        |
| `hooks/`                    | Datos en vivo de un perfil.                                                                                                                                               |
| `drawer/`                   | Colores de los drawers.                                                                                                                                                   |

Los hooks:

- **`usePerfilDe`:** el perfil de otra persona, compartido en toda la app.
- **`usePerfilPublico`:** el perfil público completo.
- **`useSeguidores`:** contadores y seguir.
- **`useSigoA` y `useSiguiendo`:** si sigues a alguien.
- **`useUsernameDisponible`:** si un @usuario está libre.

### Editar perfil y sus drawers (`editar/`)

| Archivo                                                                                                  | Qué tiene                                                                                                            |
| -------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `PantallaEditarPerfil.tsx`                                                                               | La pantalla de editar: la vista previa arriba y las filas que abren cada drawer. **Empieza por aquí.**               |
| `SheetEditar.tsx`                                                                                        | El drawer base de todos: línea, título, X y flecha de volver. Se ajusta al alto del contenido. Define `HOST_SESION`. |
| `BotonGuardar.tsx`                                                                                       | El botón principal de los drawers (Guardar, Usar este fondo...), con su ruedita mientras guarda.                     |
| `SheetAvatar.tsx`, `SelectorAvatar.tsx`, `CarruselAvatares.tsx`, `CamaraCircular.tsx`, `AjustarFoto.tsx` | La foto: elegir avatar o foto, tomarla con la cámara y recortarla en círculo.                                        |
| `SheetFondo.tsx`, `CarruselFondos.tsx`                                                                   | El fondo de la portada.                                                                                              |
| `SheetsTexto.tsx`                                                                                        | Nombre, descripción y @usuario (con la revisión de si está libre).                                                   |
| `SheetTarjeta.tsx`                                                                                       | El diseño de la tarjeta grande: mensaje de abajo, píldora y sus colores, con vista previa real.                      |
| `VistaPreviaPerfil.tsx`                                                                                  | La vista previa del perfil que se va editando.                                                                       |
| `editarTema.ts`                                                                                          | Tipografía, colores y medidas de editar perfil. Los colores de los drawers están en `drawer/temaDrawer.ts`.          |

- **Dónde se dibujan.** Los drawers que usan datos de la sesión se dibujan en `HOST_SESION`, una capa dentro de los providers de la sesión. La capa de HeroUI está fuera de ellos.
- **Guardar.** Mientras guardan, el botón muestra una ruedita y no se puede volver a tocar.

### Datos y reglas

| Archivo                                                                                                                          | Qué tiene                                                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `logica/ProveedorPerfil.tsx`                                                                                                     | El perfil propio en vivo y cómo guardarlo (`useProfile`).                                                    |
| `logica/temasPerfil.ts`                                                                                                          | Tipos y opciones del perfil: colores, píldoras, el diseño de la tarjeta grande y sus límites.                |
| `logica/mapeoPerfil.ts`                                                                                                          | Convierte el documento de Firestore en datos del perfil y al revés. Tiene pruebas en `tests/domain.test.ts`. |
| `logica/nombreUsuario.ts`                                                                                                        | Reglas del @usuario: normalizar, validar y sugerir. Tiene pruebas.                                           |
| `logica/repositorioPerfil.ts`, `logica/repositorioSeguidores.ts`, `logica/repositorioUsername.ts`, `logica/repositorioCuenta.ts` | Las lecturas y escrituras en Firestore.                                                                      |
| `logica/guardarPerfilPropio.ts`                                                                                                  | Guarda el perfil propio, subiendo antes la foto si es nueva.                                                 |
| `logica/estilos.ts`                                                                                                              | Colores y medidas compartidas del perfil.                                                                    |
| `iconosPerfil.tsx`                                                                                                               | Los iconos de línea que usa toda la app.                                                                     |

## Cómo funciona

- **Header sin fundido.** Cuando el nombre grande pasa por arriba, el header baja entero y sólido (en el hilo de UI).
- **Pausa al moverse.** Mientras algo se mueve, las animaciones decorativas se pausan (`PausaBrilloContext`): el brillo de las insignias, también durante el rebote de arriba.
- **Carga.** Mientras cargan, las publicaciones y la lista de seguidores muestran esqueletos con el `Skeleton` de HeroUI.

## Cambios comunes

- **Alto de la portada o del header:** `ALTO_PORTADA` en `1-portada.tsx` y `ALTO_HEADER` en `2-barra-superior.tsx`.
- **Tamaño del avatar o cuánto sobresale:** `LADO_AVATAR` en `logica/estilos.ts`, y `SOLAPE_AVATAR` y `BORDE_AVATAR` en `3-informacion.tsx`.
- **Cuánto tarda en bajar el header:** `ENTRADA_HEADER` en `VistaPerfil.tsx`.
- **Opciones de los ajustes:** `5-ajustes.tsx`.
