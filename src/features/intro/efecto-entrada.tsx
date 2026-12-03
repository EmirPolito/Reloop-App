import { Image } from "expo-image";
import * as SplashScreen from "expo-splash-screen";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

// preventAutoHideAsync() ya se llama en app/_layout.tsx; aquí solo se oculta (hideAsync).

/* ------------------------------------------------------------------ */
/* Ajustes                                                            */
/* ------------------------------------------------------------------ */
const AZUL = "#ecececff";

/** Ícono de la app (cuadrado), centrado y con las esquinas redondeadas. */
const LOGO = require("@/assets/images/iconos-app/favicon.jpg");
const LOGO_LADO_MAX = 108; // dp
const LOGO_LADO_FRACCION = 0.26; // del ancho de la pantalla, sin pasar del máximo
const LOGO_RADIO = 0.225; // radio de las esquinas, en fracción del lado (como un ícono de app)

/** Inicio de la salida (desde que arranca la entrada) y duraciones. */
const SALIDA_EN_MS = 1300;
/**
 * TEMPORAL (para revisar el diseño): la animación se queda flotando hasta tocar la
 * pantalla. Poner en `false` para que salga sola a los SALIDA_EN_MS.
 */
const ESPERAR_TOQUE = true;
const IMPLOSION_MS = 420;
/** Cuando los objetos entran al logo, este late un poco. */
const LATIDO_MS = 140;
/** Después, el logo crece y se desvanece junto con el fondo hacia el siguiente módulo. */
const LOGO_SALE_MS = 380;
const FONDO_MS = 420;

const RESORTE_LOGO = { damping: 11, stiffness: 170, mass: 0.9 };
const RESORTE_OBJETOS = { damping: 14, stiffness: 120, mass: 0.8 };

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
  /** Retraso de salida desde el centro (ms). */
  delay: number;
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
    delay: 0,
    size: 0.27,
  },
  {
    id: "p2",
    source: require("@/assets/images/efecto-entrada/2.png"),
    targetX: 0.12,
    targetY: -0.94,
    rotation: 12,
    delay: 40,
    size: 0.22,
  },
  {
    id: "p3",
    source: require("@/assets/images/efecto-entrada/3.png"),
    targetX: 0.84,
    targetY: -0.64,
    rotation: 20,
    delay: 80,
    size: 0.27,
  },
  {
    id: "p4",
    source: require("@/assets/images/efecto-entrada/4.png"),
    targetX: -0.92,
    targetY: -0.24,
    rotation: -10,
    delay: 120,
    size: 0.22,
  },
  {
    id: "p5",
    source: require("@/assets/images/efecto-entrada/5.png"),
    targetX: 0.92,
    targetY: -0.12,
    rotation: 14,
    delay: 60,
    size: 0.22,
  },
  {
    id: "p6",
    source: require("@/assets/images/efecto-entrada/6.png"),
    targetX: -0.76,
    targetY: 0.3,
    rotation: -8,
    delay: 100,
    size: 0.28,
  },
  {
    id: "p7",
    source: require("@/assets/images/efecto-entrada/7.png"),
    targetX: 0.78,
    targetY: 0.38,
    rotation: -16,
    delay: 20,
    size: 0.26,
  },
  {
    id: "p8",
    source: require("@/assets/images/efecto-entrada/8.png"),
    targetX: -0.24,
    targetY: 0.62,
    rotation: 10,
    delay: 140,
    size: 0.24,
  },
  {
    id: "p9",
    source: require("@/assets/images/efecto-entrada/9.png"),
    targetX: 0.3,
    targetY: 0.84,
    rotation: -12,
    delay: 180,
    size: 0.25,
  },
  {
    id: "p10",
    source: require("@/assets/images/efecto-entrada/10.png"),
    targetX: -0.82,
    targetY: 0.9,
    rotation: 18,
    delay: 160,
    size: 0.24,
  },
  {
    id: "p11",
    source: require("@/assets/images/efecto-entrada/11.png"),
    targetX: 0.88,
    targetY: 0.92,
    rotation: -6,
    delay: 200,
    size: 0.22,
  },
  {
    id: "p12",
    source: require("@/assets/images/efecto-entrada/12.png"),
    targetX: -0.42,
    targetY: -0.5,
    rotation: 14,
    delay: 70,
    size: 0.2,
  },
  {
    id: "p13",
    source: require("@/assets/images/efecto-entrada/13.png"),
    targetX: 0.48,
    targetY: -0.4,
    rotation: -12,
    delay: 110,
    size: 0.2,
  },
  {
    id: "p14",
    source: require("@/assets/images/efecto-entrada/14.png"),
    targetX: -0.62,
    targetY: 0.02,
    rotation: 8,
    delay: 150,
    size: 0.17,
  },
  {
    id: "p15",
    source: require("@/assets/images/efecto-entrada/15.png"),
    targetX: 0.52,
    targetY: 0.14,
    rotation: 10,
    delay: 190,
    size: 0.18,
  },
  {
    id: "p16",
    source: require("@/assets/images/efecto-entrada/16.png"),
    targetX: 0.02,
    targetY: 0.42,
    rotation: -8,
    delay: 230,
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
/** true desde que el fondo azul empieza a irse: el login puede animar su entrada. */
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

/** `true` desde que la capa azul empieza a desvanecerse y deja ver la app. */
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
  const flotar = useSharedValue(0);
  const salida = useSharedValue(0); // implosión de objetos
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

  // 1) Logo cargado y vista medida: se oculta la splash nativa y empieza la entrada radial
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
          logoEntrada.set(withSpring(1, RESORTE_LOGO));
          flotar.set(
            withRepeat(
              withTiming(1, { duration: 1600, easing: Easing.linear }),
              -1,
            ),
          );
        }
        // Cada objeto arranca su propio resorte (con su retraso) al ver `iniciado`
        setIniciado(true);
        if (!ESPERAR_TOQUE) {
          timer = setTimeout(() => setPuedeSalir(true), SALIDA_EN_MS);
        }
      });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [ready, sinMovimiento, logoEntrada, flotar]);

  // 2) Pasado el instante de flotación y resuelta la sesión: los objetos se meten al logo,
  //    el logo late y luego crece y se desvanece con el fondo hacia el siguiente módulo.
  useEffect(() => {
    if (!puedeSalir || !isAppReady) return;
    salida.set(
      withTiming(1, {
        duration: IMPLOSION_MS,
        easing: Easing.in(Easing.cubic),
      }),
    );
    // Late justo cuando los objetos lo alcanzan
    latido.set(
      withDelay(
        IMPLOSION_MS - 80,
        withSequence(
          withTiming(1, {
            duration: LATIDO_MS,
            easing: Easing.out(Easing.quad),
          }),
          withTiming(0, {
            duration: LATIDO_MS,
            easing: Easing.inOut(Easing.quad),
          }),
        ),
      ),
    );
    const inicioSalida = IMPLOSION_MS + LATIDO_MS * 2;
    logoSale.set(
      withDelay(
        inicioSalida,
        withTiming(1, {
          duration: LOGO_SALE_MS,
          easing: Easing.in(Easing.quad),
        }),
      ),
    );
    fondo.set(
      withDelay(
        inicioSalida,
        withTiming(
          1,
          { duration: FONDO_MS, easing: Easing.out(Easing.quad) },
          (ok) => {
            if (ok) scheduleOnRN(onFinish);
          },
        ),
      ),
    );
    // El login empieza su entrada cuando el fondo empieza a irse
    const timer = setTimeout(marcarRevelada, inicioSalida);
    return () => clearTimeout(timer);
  }, [puedeSalir, isAppReady, salida, latido, logoSale, fondo, onFinish]);

  const fondoStyle = useAnimatedStyle(() => ({ opacity: 1 - fondo.get() }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: 1 - logoSale.get(),
    transform: [
      {
        scale:
          logoEntrada.get() *
          (1 + latido.get() * 0.08) *
          (1 + logoSale.get() * 0.5),
      },
    ],
  }));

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

        <Animated.View
          style={[
            styles.logo,
            {
              width: logoLado,
              height: logoLado,
              borderRadius: logoLado * LOGO_RADIO,
            },
            logoStyle,
          ]}
        >
          <Image
            source={LOGO}
            style={{
              width: logoLado,
              height: logoLado,
              borderRadius: logoLado * LOGO_RADIO,
            }}
            contentFit="cover"
            transition={0}
            accessibilityLabel="ReLoop"
            onLoad={() => setReady((r) => ({ ...r, logoLoaded: true }))}
            onError={terminarSinAnimar}
          />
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
 * Un objeto: nace en el centro (0, 0, escala 0) y sale con resorte hacia su destino tras
 * su retraso; flota con una oscilación sutil y, en la salida, vuelve rápido al centro.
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

  useEffect(() => {
    if (!iniciado) return;
    entrada.set(
      sinMovimiento
        ? 1
        : withDelay(elemento.delay, withSpring(1, RESORTE_OBJETOS)),
    );
  }, [iniciado, sinMovimiento, elemento.delay, entrada]);

  // Desfase distinto por objeto para que no oscilen todos a la vez
  const fase = indice * 1.7;

  const estilo = useAnimatedStyle(() => {
    const p = entrada.get() * (1 - salida.get());
    const oscilacion = Math.sin(flotar.get() * Math.PI * 2 + fase) * 4;
    return {
      // Siguen visibles mientras se encogen hacia el logo; solo se apagan al final
      opacity: Math.min(1, (1 - salida.get()) / 0.2),
      transform: [
        { translateX: destinoX * p },
        { translateY: destinoY * p + oscilacion * entrada.get() },
        { rotate: `${elemento.rotation * p}deg` },
        { scale: p },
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
  fondo: { backgroundColor: AZUL },
  logo: {
    backgroundColor: "#FFFFFF",
  },
  // Todos parten del centro de la pantalla (el contenedor los centra)
  flotante: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});
