/**
 * Piezas y estilos compartidos por las pantallas de acceso:
 * - `PantallaCristal`: Iniciar sesión y Registrarse (carrusel diagonal de publicaciones con degradado).
 * - `PantallaCurva`: Recuperar contraseña y Verificar correo (parte oscura y card blanca curva).
 * - `CampoCristal`, `EnlaceCristal`, `estilosCristal` y `validarPorCampo`: los usan todas.
 */
import { LinearGradient } from "expo-linear-gradient";
import { Image } from "expo-image";
import { StatusBar } from "expo-status-bar";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputInstance,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  interpolate,
  useAnimatedKeyboard,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { useIntroRevelada } from "@/features/intro/efecto-entrada";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text, TextInput } from "@/features/shared/Text";
import { validarPorCampo } from "@/utils/validation";
import { CarruselFondo } from "./CarruselFondo";

// La validación vive en utils (sin React Native, se puede probar); se reexporta para las pantallas
export { validarPorCampo };

/** Logo de `PantallaCurva` (blanco, sobre la parte oscura). */
const LOGO = require("@/assets/images/auth/logo.png");
const LOGO_TAMANO = 78;
/** Logo actualizado de `PantallaCristal`, encima del título: letras blancas en oscuro y negras en claro. */
const LOGO_MARCA_BLANCO = require("@/assets/images/logos-reloop/reloop-logo.png");
const LOGO_MARCA_OSCURO = require("@/assets/images/logos-reloop/logoo.png");

export const BLANCO = "#FFFFFF";
export const TINTA_TENUE = "#00000087";
/** Placeholder de los campos: más suave que los iconos. */
const TINTA_PLACEHOLDER = "#00000070";
/** Cursor y selección de los campos (blancos): oscuros para que se vean */
const TINTA_CURSOR = "#101010";
export const ROJO_ERROR = "#ff463cff";
const LINK_HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };
const ANCHO_MAXIMO = 420;
const CURVA_SUAVE = Easing.bezier(0.22, 1, 0.36, 1);

/**
 * Sube la pantalla junto con el teclado, cuadro a cuadro en el hilo de UI. Sustituye a
 * KeyboardAvoidingView: ese cambiaba el alto de golpe al tocar un campo y todo brincaba.
 */
function useSubirConTeclado() {
  const insets = useSafeAreaInsets();
  const teclado = useAnimatedKeyboard();
  const inferior = insets.bottom;
  return useAnimatedStyle(() => ({
    transform: [{ translateY: -Math.max(teclado.height.get() - inferior, 0) }],
  }));
}

/** Modo oscuro elegido en la app (no el del teléfono): el degradado del fondo va a negro en vez de a blanco. */
export function useFondoOscuro(): boolean {
  return useAppTheme().isDark;
}

/** Degradado sobre el carrusel: transparente arriba y sólido donde va el formulario. */
const DEGRADADO_CLARO = [
  "rgba(255, 255, 255, 0)",
  "rgba(255, 255, 255, 0.72)",
  "#FFFFFF",
] as const;
const DEGRADADO_OSCURO = [
  "rgba(0, 0, 0, 0)",
  "rgba(0, 0, 0, 0.72)",
  "#000000",
] as const;
const PARADAS_DEGRADADO = [0.2, 0.42, 0.56] as const;

/**
 * Fondo de Iniciar sesión y Registrarse: el carrusel de publicaciones con el degradado
 * (blanco o negro según el tema de la app). Va en el layout de acceso, detrás de las pantallas,
 * y no dentro de `PantallaCristal`, para que el carrusel siga corriendo al cambiar entre
 * Iniciar sesión y Registrarse.
 */
export function FondoCristal() {
  const oscuro = useFondoOscuro();
  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        !oscuro && styles.rootClaro,
      ]}
    >
      <CarruselFondo />
      <LinearGradient
        colors={oscuro ? DEGRADADO_OSCURO : DEGRADADO_CLARO}
        locations={PARADAS_DEGRADADO}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

/**
 * Pantalla de acceso (sobre `FondoCristal`): logo, título y formulario.
 * El contenido de la card (campos y botón) y lo que va debajo se pasan desde cada pantalla.
 */
export function PantallaCristal({
  titulo,
  subtitulo,
  pie,
  children,
}: {
  titulo: string;
  /** Descripción bajo el título; si no se pasa, no se muestra. */
  subtitulo?: string;
  pie?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const sinMovimiento = useReducedMotion();
  const oscuro = useFondoOscuro();
  const subirConTeclado = useSubirConTeclado();

  // Entrada de la card solo con translateY (sin scale) para evitar que los textos de las píldoras brinquen
  const entradaCard = useSharedValue(sinMovimiento ? 1 : 0);

  useEffect(() => {
    if (sinMovimiento) {
      entradaCard.set(1);
      return;
    }
    entradaCard.set(
      withDelay(
        110,
        withTiming(1, {
          duration: 600,
          easing: CURVA_SUAVE,
        }),
      ),
    );
  }, [sinMovimiento, entradaCard]);

  const estiloEntradaCard = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(entradaCard.value, [0, 1], [12, 0]) },
    ],
  }));

  // Al irse la capa azul de la animación de entrada, el título y la card suben desde abajo.
  // Si la animación ya se vio (o sin movimiento), empiezan en su sitio.
  const introRevelada = useIntroRevelada();
  const revelado = useSharedValue(introRevelada || sinMovimiento ? 1 : 0);

  useEffect(() => {
    if (introRevelada) {
      revelado.set(withTiming(1, { duration: 520, easing: CURVA_SUAVE }));
    }
  }, [introRevelada, revelado]);

  const estiloRevelarMarca = useAnimatedStyle(() => ({
    opacity: revelado.get(),
    transform: [{ translateY: interpolate(revelado.get(), [0, 1], [36, 0]) }],
  }));
  const estiloRevelarColumna = useAnimatedStyle(() => {
    // Un poco después que el título
    const p = interpolate(revelado.get(), [0.15, 1], [0, 1], "clamp");
    return {
      opacity: p,
      transform: [{ translateY: interpolate(p, [0, 1], [56, 0]) }],
    };
  });

  const entradaSuave = (delayMs: number) =>
    sinMovimiento
      ? undefined
      : FadeIn.duration(520).delay(delayMs).easing(CURVA_SUAVE);

  return (
    // Transparente: el carrusel y el degradado van detrás, en el layout (ver `FondoCristal`)
    <View style={styles.flex}>
      <StatusBar style={oscuro ? "light" : "dark"} />

      <Animated.View style={[styles.flex, subirConTeclado]}>
        <View style={styles.pantalla}>
          {/* Sin ScrollView: el formulario cabe en la pantalla y solo sube con el teclado. Con
              scroll, iOS y Android además lo recorrían solos hacia el campo tocado y todo
              brincaba dos veces. Tocar fuera de los campos cierra el teclado */}
          <Pressable
            accessible={false}
            onPress={Keyboard.dismiss}
            style={[
              styles.flex,
              styles.contenido,
              {
                paddingTop: insets.top + 4,
                paddingBottom: insets.bottom + 14,
              },
            ]}
          >
            {/* ── BLOQUE CENTRAL ELEVADO ─────────────────────────── */}
            <View style={styles.centroContenedor}>
              {/* Título + Descripción ancha */}
              <Animated.View style={[styles.marca, estiloRevelarMarca]}>
                <Animated.View
                  entering={entradaSuave(140)}
                  style={styles.textosMarca}
                >
                  <Image
                    source={oscuro ? LOGO_MARCA_BLANCO : LOGO_MARCA_OSCURO}
                    contentFit="contain"
                    transition={0}
                    accessibilityLabel="Logo de ReLoop"
                    style={styles.logoMarca}
                  />
                  <Text
                    accessibilityRole="header"
                    style={[styles.titulo, !oscuro && styles.textoClaro]}
                  >
                    {titulo}
                  </Text>
                  {subtitulo ? (
                    <Text
                      style={[styles.subtitulo, !oscuro && styles.textoClaro]}
                    >
                      {subtitulo}
                    </Text>
                  ) : null}
                </Animated.View>
              </Animated.View>

              <Animated.View style={[styles.columna, estiloRevelarColumna]}>
                {/* Formulario directo sobre el degradado */}
                <Animated.View style={[styles.tarjeta, estiloEntradaCard]}>
                  {children}
                </Animated.View>

                {pie ? (
                  <Animated.View entering={entradaSuave(260)}>
                    {pie}
                  </Animated.View>
                ) : null}
              </Animated.View>
            </View>
          </Pressable>
        </View>
      </Animated.View>
    </View>
  );
}

/** Color de la parte de arriba de `PantallaCurva`. */
const COLOR_FONDO_CURVA = "#181818ff";
const IMAGEN_CURVA_TAMANO = 145;
const ALTO_CURVA = 60;

/**
 * Pantalla con la parte de arriba oscura (logo, título, descripción e imagen)
 * y una card blanca con el borde superior curvo donde va el formulario.
 * La imagen no se anima para que aparezca de inmediato.
 */
export function PantallaCurva({
  titulo,
  descripcion,
  imagen,
  imagenLabel,
  children,
}: {
  titulo: string;
  descripcion: string;
  imagen: number;
  imagenLabel: string;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const sinMovimiento = useReducedMotion();
  const subirConTeclado = useSubirConTeclado();

  const aparecer = (delayMs: number) =>
    sinMovimiento
      ? undefined
      : FadeIn.duration(520).delay(delayMs).easing(CURVA_SUAVE);

  return (
    <View style={styles.curvaRoot}>
      <StatusBar style="light" />

      <Animated.View style={[styles.flex, subirConTeclado]}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.curvaContenido}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* ── Parte oscura: logo, título, descripción e imagen ── */}
          <View style={[styles.curvaArriba, { paddingTop: insets.top + 4 }]}>
            <Animated.View entering={aparecer(0)}>
              <Image
                source={LOGO}
                contentFit="contain"
                transition={0}
                accessibilityLabel="Logo de ReLoop"
                style={styles.logo}
              />
            </Animated.View>

            <View style={styles.flex} />

            <Animated.View entering={aparecer(60)} style={styles.curvaTextos}>
              <Text accessibilityRole="header" style={styles.curvaTitulo}>
                {titulo}
              </Text>
              <Text style={styles.curvaDescripcion}>{descripcion}</Text>
            </Animated.View>

            <Image
              source={imagen}
              contentFit="contain"
              transition={0}
              accessibilityLabel={imagenLabel}
              style={styles.curvaImagen}
            />
          </View>

          {/* ── Card blanca con borde superior curvo ── */}
          <Animated.View
            entering={
              sinMovimiento
                ? undefined
                : FadeInDown.duration(600).delay(110).easing(CURVA_SUAVE)
            }
            style={[styles.curvaCard, { minHeight: height * 0.46 }]}
          >
            <Svg
              width="100%"
              height={ALTO_CURVA}
              viewBox="0 0 100 20"
              preserveAspectRatio="none"
              style={styles.curvaBorde}
            >
              <Path d="M0 20 Q50 -20 100 20 Z" fill={BLANCO} />
            </Svg>

            <View
              style={[
                styles.curvaCardContenido,
                { paddingBottom: insets.bottom + 20 },
              ]}
            >
              {children}
            </View>
          </Animated.View>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

/**
 * Enlace de texto que va debajo de la card: un prefijo opcional
 * y la acción (en semibold), que es lo único que responde al toque y al hover.
 */
export function EnlaceCristal({
  prefijo,
  texto,
  onPress,
  oscuro = false,
}: {
  prefijo?: string;
  texto: string;
  onPress: () => void;
  /** Texto oscuro, para usarlo sobre fondo claro. */
  oscuro?: boolean;
}) {
  const [hover, setHover] = useState(false);

  return (
    <View style={styles.enlaceFila}>
      {prefijo ? (
        <Text style={[styles.olvidoTexto, oscuro && styles.enlaceOscuro]}>
          {prefijo}{" "}
        </Text>
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={onPress}
        onHoverIn={() => setHover(true)}
        onHoverOut={() => setHover(false)}
        hitSlop={LINK_HIT_SLOP}
      >
        {({ pressed }) => (
          <Text
            style={[
              styles.olvidoTexto,
              prefijo && styles.enlaceAccion,
              oscuro && styles.enlaceOscuro,
              oscuro && prefijo && styles.enlaceAccionOscura,
              (pressed || hover) && { opacity: 0.6 },
            ]}
          >
            {texto}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

/**
 * Campo de altura fija: mantiene siempre su borde blanco translúcido.
 * El mensaje de error en rojo se superpone al texto y desaparece (con un desvanecido
 * suave) al tocar el campo o al empezar a escribir.
 * El valor nunca se borra: al escribir se continúa sobre lo que ya había.
 */
export function CampoCristal({
  icon,
  accion,
  error,
  estiloCampo,
  onQuitarError,
  ...inputProps
}: TextInputProps & {
  icon: ReactNode;
  accion?: ReactNode;
  error?: string;
  /** Ajustes del contenedor del campo (p. ej. otro fondo sobre una card blanca). */
  estiloCampo?: StyleProp<ViewStyle>;
  /** Quita el error; se llama al tocar el campo mientras se muestra */
  onQuitarError?: () => void;
}) {
  const hayError = Boolean(error);
  const oscuro = useFondoOscuro();
  // En iOS una vista con opacidad 0 no recibe toques: mientras se ve el error, el input
  // queda invisible y no se podría enfocar. Por eso todo el campo enfoca el input al tocarlo.
  const inputRef = useRef<TextInputInstance>(null);

  // Opacidad del texto real: se oculta rápido al aparecer el error
  // y regresa suavemente mientras el error se desvanece.
  const visibilidadTexto = useSharedValue(hayError ? 0 : 1);

  useEffect(() => {
    visibilidadTexto.set(
      withTiming(hayError ? 0 : 1, {
        duration: hayError ? 140 : 280,
        easing: CURVA_SUAVE,
      }),
    );
  }, [hayError, visibilidadTexto]);

  const estiloTexto = useAnimatedStyle(() => ({
    opacity: visibilidadTexto.value,
  }));

  return (
    <Pressable
      accessible={false}
      onPress={() => inputRef.current?.focus()}
      style={[styles.campo, !oscuro && styles.campoBordeClaro, estiloCampo]}
    >
      <View style={styles.campoFila}>
        {icon}
        <View style={styles.campoZonaTexto}>
          <Animated.View style={[styles.campoCapaTexto, estiloTexto]}>
            <TextInput
              ref={inputRef}
              placeholderTextColor={TINTA_PLACEHOLDER}
              // El cursor y la selección en oscuro: sobre el campo blanco no se veían
              selectionColor={TINTA_CURSOR}
              cursorColor={TINTA_CURSOR}
              style={styles.campoTexto}
              {...inputProps}
              onFocus={(e) => {
                // Al tocar el campo se quita el error para escribir de nuevo
                if (hayError) onQuitarError?.();
                inputProps.onFocus?.(e);
              }}
            />
          </Animated.View>

          {hayError ? (
            <Animated.View
              key={error}
              pointerEvents="none"
              entering={FadeIn.duration(160)}
              exiting={FadeOut.duration(280).easing(CURVA_SUAVE)}
              style={styles.campoCapaError}
            >
              <Text
                numberOfLines={1}
                accessibilityLiveRegion="polite"
                style={styles.campoTextoError}
              >
                {error}
              </Text>
            </Animated.View>
          ) : null}
        </View>
        {accion}
      </View>
    </Pressable>
  );
}

export const SOMBRA_TEXTO = {
  textShadowColor: "rgba(0, 0, 0, 0.18)",
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 8,
};

/** Borde fino con reflejo superior. */
const BORDE_LUZ = {
  borderWidth: 1,
  borderColor: "rgba(255, 255, 255, 0.27)",
  borderTopColor: "rgba(255, 255, 255, 0.31)",
} as const;

/** Estilos que cada pantalla usa dentro de la card (formulario y botón). */
export const estilosCristal = StyleSheet.create({
  formulario: { gap: 13.5 },

  // Botón píldora blanca
  boton: {
    height: 50,
    marginTop: 28,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#101010",
  },
  botonDeshabilitado: { opacity: 0.6 },
  // Un poco más alto: los botones de la card blanca (Verificar correo y Recuperar contraseña)
  botonAlto: { height: 56 },
  // Botón blanco con borde para la acción secundaria
  botonSecundario: {
    backgroundColor: BLANCO,
    borderWidth: 1.2,
    borderColor: "#E5E7EB",
  },
  botonSecundarioTexto: { color: "#101010" },
  // Separación corta entre el campo y el botón dentro de la card blanca
  botonCerca: { marginTop: 15 },
  // Primer botón de la card blanca cuando no hay campo arriba
  botonPrimero: { marginTop: 0 },
  // Campo gris para que se distinga sobre la card blanca
  campoClaro: { backgroundColor: "#F2F2F4", borderColor: "#E7E7EA" },
  // Avisos bajo los botones en la card blanca
  aviso: {
    marginTop: 14,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
    color: TINTA_TENUE,
  },
  avisoError: { color: ROJO_ERROR },
  botonTexto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    lineHeight: 20,
    includeFontPadding: false,
    textAlign: "center",
    color: "#ffffff",
  },
});

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden", backgroundColor: "#000000" },
  rootClaro: { backgroundColor: BLANCO },
  flex: { flex: 1 },
  // Título y enlaces oscuros sobre el degradado blanco
  textoClaro: {
    color: "#101010",
    textShadowColor: "transparent",
    textShadowRadius: 0,
  },

  pantalla: {
    flex: 1,
    zIndex: 0,
    overflow: "hidden",
    backgroundColor: "transparent",
  },

  contenido: {
    flexGrow: 1,
    paddingHorizontal: 19,
  },

  logo: {
    width: LOGO_TAMANO,
    height: LOGO_TAMANO,
    borderRadius: 19,
  },
  // Logo encima del título (proporción del PNG: 1178 × 379)
  logoMarca: {
    width: 124,
    height: 40,
    marginBottom: 14,
  },

  // El título y el formulario van abajo, sobre la parte sólida del degradado
  centroContenedor: {
    // flexGrow (no flex: 1) para que no se encoja bajo su contenido y la pantalla pueda hacer scroll
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingBottom: 22,
    width: "100%",
  },
  columna: { width: "100%", maxWidth: ANCHO_MAXIMO, alignSelf: "center" },

  // Marca a lo ancho
  marca: {
    width: "100%",
    alignItems: "center",
    marginBottom: 14,
  },
  textosMarca: {
    width: "100%",
    alignItems: "center",
  },
  titulo: {
    fontFamily: "Inter_500Medium",
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.8,
    textAlign: "center",
    color: BLANCO,
    ...SOMBRA_TEXTO,
  },
  subtitulo: {
    width: "100%",
    marginTop: 3.5,
    paddingHorizontal: 4,
    fontFamily: "Inter_400Regular",
    fontSize: 13.5,
    lineHeight: 18,
    letterSpacing: 0,
    textAlign: "center",
    color: "#ffffffeb",
    ...SOMBRA_TEXTO,
  },

  // Formulario (ya sin card: va directo sobre el degradado)
  tarjeta: {
    paddingHorizontal: 4,
    paddingTop: 10,
  },

  // Campos de altura fija con texto de error rojo sin cambiar el borde
  campo: {
    justifyContent: "center",
    height: 53,
    paddingHorizontal: 16,
    borderRadius: 999,
    backgroundColor: "#ffffffff",
    ...BORDE_LUZ,
  },
  // Sobre el degradado blanco el campo blanco necesita un borde para distinguirse
  campoBordeClaro: { borderColor: "#E4E4E7", borderTopColor: "#E4E4E7" },
  campoFila: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: "100%",
  },
  campoZonaTexto: {
    flex: 1,
    minWidth: 0,
    height: "100%",
  },
  campoCapaTexto: { flex: 1 },
  campoCapaError: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "center",
  },
  campoTexto: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: "center",
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
    letterSpacing: 0.2,
    color: "#000000ff",
    ...SOMBRA_TEXTO,
  },
  campoTextoError: {
    includeFontPadding: false,
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
    letterSpacing: 0.2,
    color: ROJO_ERROR,
    ...SOMBRA_TEXTO,
  },

  // Enlaces de abajo
  enlaceFila: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    marginTop: 16,
  },
  olvidoTexto: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    letterSpacing: 0.1,
    color: "#ffffffeb",
    ...SOMBRA_TEXTO,
  },
  enlaceAccion: { fontFamily: "Inter_600SemiBold", color: BLANCO },
  enlaceOscuro: {
    color: TINTA_TENUE,
    textShadowColor: "transparent",
    textShadowRadius: 0,
  },
  enlaceAccionOscura: { color: "#101010" },

  // PantallaCurva
  curvaRoot: { flex: 1, backgroundColor: COLOR_FONDO_CURVA },
  curvaContenido: { flexGrow: 1 },
  curvaArriba: {
    flex: 1,
    alignItems: "center",
    // Por encima de la card para que la curva blanca no tape la imagen
    zIndex: 1,
    gap: 19,
    paddingHorizontal: 20,
  },
  curvaTextos: {
    width: "100%",
    maxWidth: ANCHO_MAXIMO,
    alignItems: "center",
    marginBottom: 10,
  },
  curvaTitulo: {
    fontFamily: "Inter_500Medium",
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.8,
    textAlign: "center",
    color: BLANCO,
  },
  curvaDescripcion: {
    marginTop: 7,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    color: "#ffffffe0",
  },
  curvaImagen: {
    width: IMAGEN_CURVA_TAMANO,
    height: IMAGEN_CURVA_TAMANO,
    // Un poco más abajo sin mover la card
    transform: [{ translateY: 12 }],
  },
  curvaCard: { backgroundColor: BLANCO },
  curvaBorde: {
    position: "absolute",
    top: -ALTO_CURVA + 1,
    left: 0,
    right: 0,
  },
  curvaCardContenido: {
    width: "100%",
    maxWidth: ANCHO_MAXIMO,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingTop: 40,
  },
});
