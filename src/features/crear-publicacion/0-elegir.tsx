import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { IconoCandadoLinea } from "@/components/iconos/iconosApp";
import { Text } from "@/components/ui/Texto";
import {
  ORDEN_TARJETAS,
  TARJETAS_CATEGORIA,
} from "@/constants/tarjetasCategoria";
import {
  ANUNCIOS_POR_MES,
  renovacionAnuncios,
} from "@/features/anuncios/logica/reglasAnuncio";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { PolvoTarjeta, useRelojPolvo } from "./components/PolvoTarjeta";
import { FORM_CATEGORY_LABELS } from "./logica/reglasBorrador";

/** Un poco más que el banner del perfil */
const ALTO_TARJETA = 115;

const DESCRIPCIONES: Record<CategoryId, string> = {
  mascota: "Encuentra un hogar para una mascota",
  cambio: "Cambia lo que no usas por algo que necesites",
  donacion: "Regala lo que ya no usas a tu comunidad",
  servicio: "Ofrece y comparte servicios de streaming",
  comida: "Vende tus platillos y postres en tu comunidad",
  venta: "Vende productos nuevos o usados en tu campus",
};

const IMAGEN_ANUNCIO = require("@/assets/images/crear-publicacion/anuncios.png");

/** Paso 1: el subtítulo, la descripción y una tarjeta de color por cada cosa que se puede crear */
export function ElegirQueCrear({
  onElegir,
  onAnuncio,
  onPremium,
  premium,
  restantes,
}: {
  onElegir: (id: CategoryId) => void;
  onAnuncio: () => void;
  onPremium: () => void;
  premium: boolean;
  /** Anuncios que le quedan este mes; `null` mientras se cuentan */
  restantes: number | null;
}) {
  const { isDark } = useAppTheme();
  // Un solo reloj para el polvo de todas las tarjetas; se detiene al salir de la pantalla
  const reloj = useRelojPolvo();
  return (
    <>
      <Text
        style={[estilos.subtitulo, { color: isDark ? "#F1F5F9" : "#101010" }]}
      >
        ¿Qué quieres publicar?
      </Text>
      <Text
        style={[estilos.descripcion, { color: isDark ? "#C4C7CC" : "#6B6B6B" }]}
      >
        Elige el tipo; luego agregas fotos y datos.
      </Text>

      <View style={estilos.opciones}>
        {ORDEN_TARJETAS.map((id) => {
          const { colores, imagen, medida } = TARJETAS_CATEGORIA[id];
          return (
            <Tarjeta
              key={id}
              nombre={FORM_CATEGORY_LABELS[id]}
              descripcion={DESCRIPCIONES[id]}
              colores={colores}
              reloj={reloj}
              onPress={() => onElegir(id)}
            >
              <Image
                source={imagen}
                contentFit="contain"
                transition={0}
                style={medida}
              />
            </Tarjeta>
          );
        })}
        <TarjetaAnuncio
          premium={premium}
          restantes={restantes}
          reloj={reloj}
          onAnuncio={onAnuncio}
          onPremium={onPremium}
        />
      </View>
    </>
  );
}

const GRIS: [string, string] = ["#6B7280", "#A6AEBB"];
/** Con Premium: negra en varios tonos con un arcoíris vivo (el borde y un velo a la derecha) */
const ARCOIRIS = [
  "#FF2D55",
  "#FF8A00",
  "#FFD60A",
  "#30D158",
  "#00B4FF",
  "#5E5CE6",
  "#D63AF9",
] as const;
/** El velo: el arcoíris suave, que deja blanco el lado de los textos */
const VELO_ARCOIRIS = ARCOIRIS.map((color) => `${color}55`) as unknown as [
  string,
  string,
  ...string[],
];
/** Los tonos del negro, del más oscuro (los textos) a uno grafito */
const NEGROS: [string, string, string] = ["#050507", "#14141A", "#2A2A33"];
const NEGRO_A_NADA: [string, string] = ["#08080B", "rgba(8,8,11,0)"];
/** Lo que el sello sale de la tarjeta por arriba: la mitad de su alto */
const ALTO_SELLO = 24;
/** El brillo que cruza el sello: de una orilla a la otra, sin prisa, y descansa entre pasadas */
const BRILLO_DESDE = -30;
const BRILLO_HASTA = 110;
const BRILLO_MS = 1100;
const BRILLO_PAUSA_MS = 1400;
const REFLEJO: [string, string, string] = [
  "rgba(255,255,255,0)",
  "rgba(255,255,255,0.55)",
  "rgba(255,255,255,0)",
];
/** El rojo del sello: el del megáfono de la imagen (#B72226), apenas más claro a la derecha */
const ROJOS: [string, string] = ["#B72226", "#CF2B30"];

/** El sello de Premium: rojo, con un brillo blanco que lo cruza de vez en cuando */
function SelloPremium({ candado }: { candado: boolean }) {
  const reduceMotion = useReducedMotion();
  const x = useSharedValue(BRILLO_DESDE);
  useEffect(() => {
    if (reduceMotion) return;
    x.set(
      withRepeat(
        withSequence(
          withTiming(BRILLO_HASTA, {
            duration: BRILLO_MS,
            easing: Easing.inOut(Easing.quad),
          }),
          withDelay(BRILLO_PAUSA_MS, withTiming(BRILLO_DESDE, { duration: 0 })),
        ),
        -1,
      ),
    );
    return () => cancelAnimation(x);
  }, [reduceMotion, x]);
  const estiloBrillo = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { rotate: "15deg" }],
  }));
  return (
    <View style={estilos.sello}>
      <LinearGradient
        colors={ROJOS}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={estilos.selloDentro}
      >
        {candado ? <IconoCandadoLinea size={13} color="#FFFFFF" /> : null}
        <Text style={estilos.textoSello}>Premium</Text>
        <Animated.View
          pointerEvents="none"
          style={[estilos.brillo, estiloBrillo]}
        >
          <LinearGradient
            colors={REFLEJO}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

/**
 * La de anuncio, solo de Premium. Sin Premium se ve apagada, con el sello con candado y un botón
 * que lleva a Premium. Con Premium es negra en varios tonos con un arcoíris (borde y velo) y un
 * punto blanco por cada uno de los 8 que le quedan este mes; sin ninguno se apaga y dice cuándo se renuevan.
 * El sello rojo de Premium, con su brillo y su sombra, sale por arriba de la tarjeta: se ve la mitad.
 */
function TarjetaAnuncio({
  premium,
  restantes,
  reloj,
  onAnuncio,
  onPremium,
}: {
  premium: boolean;
  restantes: number | null;
  reloj: SharedValue<number>;
  onAnuncio: () => void;
  onPremium: () => void;
}) {
  // Mientras se cuentan, no se bloquea: la pantalla del anuncio vuelve a revisar
  const agotados = premium && restantes === 0;
  const apagada = !premium || agotados;
  // Solo para leerlo hoy: el mes de la renovación no cambia mientras está abierta
  const [hoy] = useState(() => Date.now());

  let detalle = "Destaca en el inicio 48 h";
  if (!premium) detalle = "Exclusivo de Premium";
  else if (agotados) detalle = `Se renuevan el ${renovacionAnuncios(hoy)}`;

  let etiqueta = "Anuncio. Exclusivo de Premium. Toca para obtener Premium";
  if (agotados) {
    etiqueta = `Anuncio. Ya usaste tus ${ANUNCIOS_POR_MES} anuncios de este mes. ${detalle}`;
  } else if (premium && restantes !== null) {
    etiqueta = `Anuncio. Te quedan ${restantes} de ${ANUNCIOS_POR_MES} este mes`;
  } else if (premium) etiqueta = "Anuncio";

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ disabled: agotados }}
      disabled={agotados}
      onPress={premium ? onAnuncio : onPremium}
      scaleTo={0.97}
      style={estilos.conSello}
    >
      {/* El borde de arcoíris: el degradado asoma alrededor de la tarjeta */}
      <LinearGradient
        colors={apagada ? GRIS : [...ARCOIRIS]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={estilos.borde}
      >
        <View
          style={[
            estilos.tarjeta,
            estilos.tarjetaDentro,
            { backgroundColor: apagada ? "transparent" : NEGROS[0] },
          ]}
        >
          {!apagada ? (
            <>
              <LinearGradient
                colors={NEGROS}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={VELO_ARCOIRIS}
                start={{ x: 0, y: 1 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={NEGRO_A_NADA}
                start={{ x: 0.3, y: 0 }}
                end={{ x: 0.75, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </>
          ) : null}
          <PolvoTarjeta
            semilla={"An".charCodeAt(0) + "An".charCodeAt(1)}
            reloj={reloj}
          />
          <View style={[estilos.textos, apagada && estilos.textosAnuncio]}>
            <Text numberOfLines={1} style={estilos.nombre}>
              Anuncio
            </Text>
            <Text numberOfLines={1} style={estilos.detalle}>
              {detalle}
            </Text>
            {premium && !agotados && restantes !== null ? (
              <View style={[estilos.pildora, estilos.pildoraArriba]}>
                <View style={estilos.puntos}>
                  {Array.from({ length: ANUNCIOS_POR_MES }, (_, i) => (
                    <View
                      key={i}
                      style={[
                        estilos.punto,
                        i < restantes && estilos.puntoLleno,
                      ]}
                    />
                  ))}
                </View>
                <Text
                  style={estilos.textoPildora}
                >{`Quedan ${restantes}`}</Text>
              </View>
            ) : null}
            {agotados ? (
              <View style={estilos.pildora}>
                <Text style={estilos.textoPildora}>Sin anuncios este mes</Text>
              </View>
            ) : null}
            {!premium ? (
              <View style={estilos.botonPremium}>
                <Text style={estilos.textoBotonPremium}>Obtener Premium</Text>
              </View>
            ) : null}
          </View>
          <View style={[estilos.imagen, apagada && estilos.apagada]}>
            <Image
              source={IMAGEN_ANUNCIO}
              contentFit="contain"
              transition={0}
              style={estilos.anuncio}
            />
          </View>
        </View>
      </LinearGradient>
      {/* El sello rojo con su brillo, medio salido de la tarjeta; con candado si no lo tiene */}
      <SelloPremium candado={!premium} />
    </PressableScale>
  );
}

/** Con el estilo del banner del perfil: degradado, polvo, textos a la izquierda e imagen a la derecha */
function Tarjeta({
  nombre,
  descripcion,
  colores,
  reloj,
  onPress,
  children,
}: {
  nombre: string;
  descripcion: string;
  colores: [string, string];
  reloj: SharedValue<number>;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${nombre}. ${descripcion}`}
      onPress={onPress}
      scaleTo={0.97}
    >
      <LinearGradient
        colors={colores}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={estilos.tarjeta}
      >
        <PolvoTarjeta
          semilla={nombre.charCodeAt(0) + nombre.charCodeAt(1)}
          reloj={reloj}
        />
        <View style={estilos.textos}>
          <Text numberOfLines={1} style={estilos.nombre}>
            {nombre}
          </Text>
          <Text numberOfLines={3} style={estilos.detalle}>
            {descripcion}
          </Text>
        </View>
        {/* Con su propio espacio: los textos nunca la tocan */}
        <View style={estilos.imagen}>{children}</View>
      </LinearGradient>
    </PressableScale>
  );
}

const estilos = StyleSheet.create({
  subtitulo: {
    marginTop: 23,
    fontFamily: "Inter_600SemiBold",
    fontSize: 20,
    letterSpacing: -0.4,
  },
  descripcion: {
    marginTop: 4,
    marginBottom: 22,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    lineHeight: 20,
  },
  opciones: { gap: 16 },
  tarjeta: {
    height: ALTO_TARJETA,
    borderRadius: 20,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingLeft: 18,
    paddingRight: 14,
  },
  // Arriba a la izquierda
  textos: { flex: 1, minWidth: 0, alignSelf: "flex-start", paddingTop: 18 },
  nombre: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 19.5,
    letterSpacing: -0.3,
    color: "#FFFFFF",
  },
  detalle: {
    marginTop: 9,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    lineHeight: 18.5,
    color: "rgba(255,255,255,0.88)",
  },
  anuncio: { width: 146, height: 146, marginTop: 8 },
  // Apagada: el nombre sigue claro, lo demás se atenúa
  textosAnuncio: { opacity: 0.92 },
  apagada: { opacity: 0.38 },
  pildora: {
    alignSelf: "flex-start",
    marginTop: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 10,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  puntos: { flexDirection: "row", gap: 3 },
  punto: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  puntoLleno: { backgroundColor: "#FFFFFF" },
  // Los que le quedan, un poco más cerca del texto
  pildoraArriba: { marginTop: 6 },
  textoPildora: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: "#FFFFFF",
    fontVariant: ["tabular-nums"],
  },
  botonPremium: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingHorizontal: 12,
    height: 26,
    borderRadius: 13,
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
  },
  textoBotonPremium: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12.5,
    color: "#1673E6",
  },
  // Deja lugar arriba a la mitad del sello que sale
  conSello: { marginTop: ALTO_SELLO / 2 },
  borde: { borderRadius: 20, padding: 1.5 },
  tarjetaDentro: { height: ALTO_TARJETA - 3, borderRadius: 18.5 },
  // Arriba a la derecha, la mitad fuera de la tarjeta; la sombra va por fuera del recorte
  sello: {
    position: "absolute",
    top: -ALTO_SELLO / 2,
    right: 18,
    height: ALTO_SELLO,
    borderRadius: ALTO_SELLO / 2,
    backgroundColor: ROJOS[0],
    shadowColor: ROJOS[0],
    shadowOpacity: 0.5,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  selloDentro: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 11,
    borderRadius: ALTO_SELLO / 2,
    overflow: "hidden",
  },
  brillo: { position: "absolute", top: -8, bottom: -8, left: 0, width: 22 },
  textoSello: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: "#FFFFFF",
  },
  imagen: {
    width: 118,
    height: ALTO_TARJETA,
    alignItems: "center",
    justifyContent: "center",
  },
});
