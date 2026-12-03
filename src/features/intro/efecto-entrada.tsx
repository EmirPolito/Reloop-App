import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as SplashScreen from "expo-splash-screen";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

// preventAutoHideAsync() ya se llama en app/_layout.tsx; aquí solo se oculta (hideAsync).

/* ------------------------------------------------------------------ */
/* Ajustes                                                            */
/* ------------------------------------------------------------------ */
const FONDO = "#FFFFFF";

/** Ícono de la app (cuadrado), centrado y con las esquinas redondeadas. */
const LOGO = require("@/assets/images/iconos-app/favicon.jpg");
const LOGO_LADO_MAX = 108; // dp
const LOGO_LADO_FRACCION = 0.26; // del ancho de la pantalla, sin pasar del máximo
const LOGO_RADIO = 0.225; // radio de las esquinas, en fracción del lado (como un ícono de app)

/**
 * Curvas: todo frena suave al llegar, sin rebotes (los rebotes se sentían de caricatura).
 * Salida rápida y decidida hacia el centro.
 */
const EXPO_SALE = Easing.bezier(0.16, 1, 0.3, 1);
const EXPO_ENTRA = Easing.bezier(0.7, 0, 0.84, 0);
const SUAVE = Easing.bezier(0.45, 0, 0.55, 1);

/** Inicio de la salida (desde que arranca la entrada). */
const SALIDA_EN_MS = 1250;
/**
 * Para revisar el diseño: en `true` la animación se queda flotando hasta tocar la pantalla.
 * En `false` (lo normal) sale sola a los SALIDA_EN_MS.
 */
const ESPERAR_TOQUE = false;

/** Entrada: el logo aparece y los objetos se abren en onda desde el centro. */
const LOGO_ENTRA_MS = 700;
const OBJETO_ENTRA_MS = 950;
/** Los de cerca salen primero y los de las orillas después (onda hacia fuera) */
const ONDA_INICIO_MS = 90;
const ONDA_RETRASO_MS = 260;
/** Brillo que cruza el logo una vez, ya asentado */
const BRILLO_EN_MS = 380;
const BRILLO_MS = 1000;
/** Vaivén lento de los objetos mientras flotan */
const FLOTAR_MS = 5200;
const FLOTAR_PX = 3;

/** Salida: los objetos vuelven al logo, este late y luego crece y se desvanece con el fondo. */
const IMPLOSION_MS = 460;
const LATIDO_MS = 150;
const LOGO_SALE_MS = 360;
const FONDO_MS = 400;

/* ------------------------------------------------------------------ */
/* Objetos flotantes                                                  */
/* ------------------------------------------------------------------ */
type ElementoFlotante = {
  id: string;
  /** Destino en fracciones del área segura: -1 = borde izquierdo/superior, 1 = derecho/inferior. */
  targetX: number;
  targetY: number;
  /** Giro final en grados. */
  rotation: number;
  /** Lado del objeto como fracción del ancho de la pantalla. */
  size: number;
  /** Imagen PNG sin fondo (`require`). */
  source: number;
};

/** Para cambiar un producto, reemplaza su `source` por tu PNG sin fondo. */
const ELEMENTOS: ElementoFlotante[] = [
  {
    id: "p1",
    source: require("@/assets/images/efecto-entrada/1.png"),
    targetX: -0.8,
    targetY: -0.8,
    rotation: -18,
    size: 0.27,
  },
  {
    id: "p2",
    source: require("@/assets/images/efecto-entrada/2.png"),
    targetX: 0.12,
    targetY: -0.94,
    rotation: 12,
    size: 0.22,
  },
  {
    id: "p3",
    source: require("@/assets/images/efecto-entrada/3.png"),
    targetX: 0.84,
    targetY: -0.64,
    rotation: 20,
    size: 0.27,
  },
  {
    id: "p4",
    source: require("@/assets/images/efecto-entrada/4.png"),
    targetX: -0.92,
    targetY: -0.24,
    rotation: -10,
    size: 0.22,
  },
  {
    id: "p5",
    source: require("@/assets/images/efecto-entrada/5.png"),
    targetX: 0.92,
    targetY: -0.12,
    rotation: 14,
    size: 0.22,
  },
  {
    id: "p6",
    source: require("@/assets/images/efecto-entrada/6.png"),
    targetX: -0.76,
    targetY: 0.3,
    rotation: -8,
    size: 0.28,
  },
  {
    id: "p7",
    source: require("@/assets/images/efecto-entrada/7.png"),
    targetX: 0.78,
    targetY: 0.38,
    rotation: -16,
    size: 0.26,
  },
  {
    id: "p8",
    source: require("@/assets/images/efecto-entrada/8.png"),
    targetX: -0.24,
    targetY: 0.62,
    rotation: 10,
    size: 0.24,
  },
  {
    id: "p9",
    source: require("@/assets/images/efecto-entrada/9.png"),
    targetX: 0.3,
    targetY: 0.84,
    rotation: -12,
    size: 0.25,
  },
  {
    id: "p10",
    source: require("@/assets/images/efecto-entrada/10.png"),
    targetX: -0.82,
    targetY: 0.9,
    rotation: 18,
    size: 0.24,
  },
  {
    id: "p11",
    source: require("@/assets/images/efecto-entrada/11.png"),
    targetX: 0.88,
    targetY: 0.92,
    rotation: -6,
    size: 0.22,
  },
  {
    id: "p12",
    source: require("@/assets/images/efecto-entrada/12.png"),
    targetX: -0.42,
    targetY: -0.5,
    rotation: 14,
    size: 0.2,
  },
  {
    id: "p13",
    source: require("@/assets/images/efecto-entrada/13.png"),
    targetX: 0.48,
    targetY: -0.4,
    rotation: -12,
    size: 0.2,
  },
  {
    id: "p14",
    source: require("@/assets/images/efecto-entrada/14.png"),
    targetX: -0.62,
    targetY: 0.02,
    rotation: 8,
    size: 0.17,
  },
  {
    id: "p15",
    source: require("@/assets/images/efecto-entrada/15.png"),
    targetX: 0.52,
    targetY: 0.14,
    rotation: 10,
    size: 0.18,
  },
  {
    id: "p16",
    source: require("@/assets/images/efecto-entrada/16.png"),
    targetX: 0.02,
    targetY: 0.42,
    rotation: -8,
    size: 0.2,
  },
];

/** Ancho de referencia para que en tabletas los objetos no crezcan sin límite. */
const ANCHO_REFERENCIA_MAX = 430;
/** Cuánto más lejos del logo llegan los objetos respecto a su `targetX/targetY`. */
const EXPANSION = 1.15;

/* ------------------------------------------------------------------ */
/* Estado compartido con la app                                       */
/* ------------------------------------------------------------------ */
// La animación se ve una vez por arranque de la app: si el árbol raíz se vuelve a montar
// en la misma sesión (p. ej. recarga en caliente), no se repite.
let hasPlayed = false;
/** true desde que el fondo empieza a irse: el login puede animar su entrada. */
let revelada = false;
const oyentesFin = new Set<() => void>();
const oyentesRevelada = new Set<() => void>();

function marcarRevelada() {
  if (revelada) return;
  revelada = true;
  oyentesRevelada.forEach((avisar) => avisar());
}

/**
 * `true` cuando la animación de entrada ya terminó (o ya se vio en este arranque). Sirve
 * para presentar algo encima de la app sin que quede debajo de la animación (onboarding).
 */
export function useIntroTerminada(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      oyentesFin.add(avisar);
      return () => oyentesFin.delete(avisar);
    },
    () => hasPlayed,
  );
}

/** `true` desde que la capa de la animación empieza a desvanecerse y deja ver la app. */
export function useIntroRevelada(): boolean {
  return useSyncExternalStore(
    (avisar) => {
      oyentesRevelada.add(avisar);
      return () => oyentesRevelada.delete(avisar);
    },
    () => revelada,
  );
}

type Props = {
  children: ReactNode;
  /** false mientras se resuelve la sesión: la salida espera a que sea true. */
  isAppReady?: boolean;
};

/**
 * Animación de entrada sobre toda la app. La app se monta debajo desde el principio, así
 * que al terminar ya está en la pantalla que le corresponde según la sesión.
 */
export function AnimatedSplash({ children, isAppReady = true }: Props) {
  const [showOverlay, setShowOverlay] = useState(!hasPlayed);

  const handleFinish = () => {
    hasPlayed = true;
    marcarRevelada();
    setShowOverlay(false);
    oyentesFin.forEach((avisar) => avisar());
  };

  return (
    <View style={styles.root}>
      {children}
      {showOverlay && (
        <SplashOverlay isAppReady={isAppReady} onFinish={handleFinish} />
      )}
    </View>
  );
}

function SplashOverlay({
  isAppReady,
  onFinish,
}: {
  isAppReady: boolean;
  onFinish: () => void;
}) {
  const { width: winW, height: winH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const sinMovimiento = useReducedMotion();

  const logoLado = Math.min(winW * LOGO_LADO_FRACCION, LOGO_LADO_MAX);

  // Semiejes del área segura alrededor del centro de la pantalla
  const semiAncho = winW / 2;
  const semiAlto = winH / 2 - Math.max(insets.top, insets.bottom);
  const anchoRef = Math.min(winW, ANCHO_REFERENCIA_MAX);

  const logoEntrada = useSharedValue(0);
  const brillo = useSharedValue(0);
  const flotar = useSharedValue(0);
  const salida = useSharedValue(0); // los objetos vuelven al logo
  const latido = useSharedValue(0);
  const logoSale = useSharedValue(0);
  const fondo = useSharedValue(0);

  const [ready, setReady] = useState({ logoLoaded: false, laidOut: false });
  const [iniciado, setIniciado] = useState(false);
  const [puedeSalir, setPuedeSalir] = useState(false);

  // Si la imagen falla no se bloquea la app: se omite la animación
  const terminarSinAnimar = () => {
    SplashScreen.hideAsync().catch(() => {});
    onFinish();
  };

  // 1) Logo cargado y vista medida: se oculta la splash nativa y empieza la entrada
  useEffect(() => {
    if (!ready.logoLoaded || !ready.laidOut) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    SplashScreen.hideAsync()
      .catch(() => {})
      .finally(() => {
        if (cancelled) return;
        if (sinMovimiento) {
          logoEntrada.set(1);
        } else {
          logoEntrada.set(
            withTiming(1, { duration: LOGO_ENTRA_MS, easing: EXPO_SALE }),
          );
          brillo.set(
            withDelay(
              BRILLO_EN_MS,
              withTiming(1, { duration: BRILLO_MS, easing: SUAVE }),
            ),
          );
          flotar.set(
            withRepeat(
              withTiming(1, { duration: FLOTAR_MS, easing: Easing.linear }),
              -1,
            ),
          );
        }
        // Cada objeto arranca su entrada (con su retraso de la onda) al ver `iniciado`
        setIniciado(true);
        if (!ESPERAR_TOQUE) {
          timer = setTimeout(() => setPuedeSalir(true), SALIDA_EN_MS);
        }
      });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [ready, sinMovimiento, logoEntrada, brillo, flotar]);

  // 2) Pasado el instante de flotación y resuelta la sesión: los objetos vuelven al logo,
  //    este late (con un toque háptico suave) y crece y se desvanece junto con el fondo.
  //    Sin movimiento, solo se desvanece todo.
  useEffect(() => {
    if (!puedeSalir || !isAppReady) return;
    const terminar = (ok?: boolean) => {
      "worklet";
      if (ok) scheduleOnRN(onFinish);
    };
    if (sinMovimiento) {
      marcarRevelada();
      fondo.set(withTiming(1, { duration: FONDO_MS }, terminar));
      return;
    }
    salida.set(withTiming(1, { duration: IMPLOSION_MS, easing: EXPO_ENTRA }));
    // Late justo cuando los objetos lo alcanzan
    latido.set(
      withDelay(
        IMPLOSION_MS - 60,
        withSequence(
          withTiming(1, { duration: LATIDO_MS, easing: EXPO_SALE }),
          withTiming(0, { duration: LATIDO_MS + 60, easing: SUAVE }),
        ),
      ),
    );
    // En web no: el navegador bloquea la vibración antes de que se toque la página
    const toque = setTimeout(
      () =>
        Platform.OS !== "web" &&
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(
          () => undefined,
        ),
      IMPLOSION_MS - 60,
    );
    const inicioSalida = IMPLOSION_MS + LATIDO_MS;
    logoSale.set(
      withDelay(
        inicioSalida,
        withTiming(1, { duration: LOGO_SALE_MS, easing: EXPO_ENTRA }),
      ),
    );
    fondo.set(
      withDelay(
        inicioSalida,
        withTiming(1, { duration: FONDO_MS, easing: SUAVE }, terminar),
      ),
    );
    // El login empieza su entrada cuando el fondo empieza a irse
    const timer = setTimeout(marcarRevelada, inicioSalida);
    return () => {
      clearTimeout(timer);
      clearTimeout(toque);
    };
  }, [
    puedeSalir,
    isAppReady,
    sinMovimiento,
    salida,
    latido,
    logoSale,
    fondo,
    onFinish,
  ]);

  const fondoStyle = useAnimatedStyle(() => ({ opacity: 1 - fondo.get() }));

  // Aparece sin escala desde cero: de 0.88 a 1, con el fundido (más sobrio)
  const logoStyle = useAnimatedStyle(() => {
    const e = logoEntrada.get();
    const sale = logoSale.get();
    return {
      opacity: e * (1 - sale),
      transform: [
        {
          scale:
            (0.88 + 0.12 * e) * (1 + latido.get() * 0.05) * (1 + sale * 0.14),
        },
      ],
    };
  });

  // Halo de color detrás del logo: se enciende con él y respira con el latido
  const haloStyle = useAnimatedStyle(() => ({
    opacity:
      logoEntrada.get() * (0.55 + latido.get() * 0.45) * (1 - logoSale.get()),
    transform: [{ scale: 0.9 + logoEntrada.get() * 0.1 + latido.get() * 0.12 }],
  }));

  // Brillo diagonal que cruza el logo una sola vez
  const brilloStyle = useAnimatedStyle(() => ({
    opacity: Math.sin(brillo.get() * Math.PI),
    transform: [
      { translateX: (brillo.get() * 2.2 - 1.1) * logoLado },
      { rotate: "20deg" },
    ],
  }));

  const halo = logoLado * 2.6;
  const radio = logoLado * LOGO_RADIO;

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents={ESPERAR_TOQUE && !puedeSalir ? "auto" : "none"}
      onLayout={() => setReady((r) => ({ ...r, laidOut: true }))}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.fondo, fondoStyle]}
      />

      <View style={styles.center}>
        <Animated.View
          pointerEvents="none"
          style={[styles.flotante, { width: halo, height: halo }, haloStyle]}
        >
          <Svg width={halo} height={halo}>
            <Defs>
              <RadialGradient id="halo-logo" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#3FA9FF" stopOpacity={0.32} />
                <Stop offset="0.45" stopColor="#2DD4BF" stopOpacity={0.12} />
                <Stop offset="1" stopColor="#2DD4BF" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle
              cx={halo / 2}
              cy={halo / 2}
              r={halo / 2}
              fill="url(#halo-logo)"
            />
          </Svg>
        </Animated.View>

        {ELEMENTOS.map((el, i) => (
          <Flotante
            key={el.id}
            elemento={el}
            indice={i}
            lado={el.size * anchoRef}
            // Se resta parte del lado para que el objeto asome sin salirse de más
            destinoX={
              el.targetX * EXPANSION * (semiAncho - el.size * anchoRef * 0.3)
            }
            destinoY={
              el.targetY * EXPANSION * (semiAlto - el.size * anchoRef * 0.3)
            }
            iniciado={iniciado}
            sinMovimiento={Boolean(sinMovimiento)}
            flotar={flotar}
            salida={salida}
          />
        ))}

        {/* La sombra va por fuera: el recorte de las esquinas (para el brillo) la cortaría */}
        <Animated.View
          style={[
            styles.logoSombra,
            { width: logoLado, height: logoLado, borderRadius: radio },
            logoStyle,
          ]}
        >
          <View
            style={[
              styles.logo,
              { width: logoLado, height: logoLado, borderRadius: radio },
            ]}
          >
            <Image
              source={LOGO}
              style={{ width: logoLado, height: logoLado }}
              contentFit="cover"
              transition={0}
              accessibilityLabel="ReLoop"
              onLoad={() => setReady((r) => ({ ...r, logoLoaded: true }))}
              onError={terminarSinAnimar}
            />
            {sinMovimiento ? null : (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.brillo,
                  { width: logoLado * 0.45, height: logoLado * 1.8 },
                  brilloStyle,
                ]}
              >
                <LinearGradient
                  colors={[
                    "rgba(255,255,255,0)",
                    "rgba(255,255,255,0.55)",
                    "rgba(255,255,255,0)",
                  ]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </View>

      {/* TEMPORAL: tocar en cualquier parte continúa hacia la app */}
      {ESPERAR_TOQUE && iniciado && !puedeSalir ? (
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Continuar"
          onPress={() => setPuedeSalir(true)}
        />
      ) : null}
    </View>
  );
}

/**
 * Un objeto: nace cerca del centro (pequeño y transparente) y se abre hacia su destino,
 * frenando suave; los de cerca salen antes que los de las orillas (onda). Flota con un vaivén
 * lento y, en la salida, vuelve rápido al logo.
 */
function Flotante({
  elemento,
  indice,
  lado,
  destinoX,
  destinoY,
  iniciado,
  sinMovimiento,
  flotar,
  salida,
}: {
  elemento: ElementoFlotante;
  indice: number;
  lado: number;
  destinoX: number;
  destinoY: number;
  iniciado: boolean;
  sinMovimiento: boolean;
  flotar: SharedValue<number>;
  salida: SharedValue<number>;
}) {
  const entrada = useSharedValue(0);
  // Qué tan lejos del centro queda (0 en el centro, ~1 en las esquinas)
  const distancia = Math.min(
    1,
    Math.hypot(elemento.targetX, elemento.targetY) / Math.SQRT2,
  );
  const retraso = ONDA_INICIO_MS + distancia * ONDA_RETRASO_MS;

  useEffect(() => {
    if (!iniciado) return;
    entrada.set(
      sinMovimiento
        ? 1
        : withDelay(
            retraso,
            withTiming(1, { duration: OBJETO_ENTRA_MS, easing: EXPO_SALE }),
          ),
    );
  }, [iniciado, sinMovimiento, retraso, entrada]);

  // Desfase distinto por objeto para que no oscilen todos a la vez
  const fase = indice * 1.7;

  const estilo = useAnimatedStyle(() => {
    const e = entrada.get();
    const s = salida.get();
    const p = e * (1 - s);
    const vaiven = Math.sin(flotar.get() * Math.PI * 2 + fase) * FLOTAR_PX;
    return {
      // Se encienden en la primera parte de su viaje y se apagan al final del regreso
      opacity: Math.min(1, e / 0.35) * Math.min(1, (1 - s) / 0.3),
      transform: [
        { translateX: destinoX * p },
        { translateY: destinoY * p + vaiven * e },
        { rotate: `${elemento.rotation * p}deg` },
        { scale: 0.35 + 0.65 * p },
      ],
    };
  });

  return (
    <Animated.View
      style={[styles.flotante, { width: lado, height: lado }, estilo]}
    >
      <Image
        source={elemento.source}
        style={{ width: lado, height: lado }}
        contentFit="contain"
        transition={0}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  fondo: { backgroundColor: FONDO },
  // Sombra suave y amplia, como un ícono apoyado sobre el fondo
  logoSombra: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#1E3A8A",
    shadowOpacity: 0.16,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  logo: {
    overflow: "hidden",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  brillo: { position: "absolute" },
  // Todos parten del centro de la pantalla (el contenedor los centra)
  flotante: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});
