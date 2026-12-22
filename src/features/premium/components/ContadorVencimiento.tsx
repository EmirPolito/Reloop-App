import { Fragment, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Keyframe } from "react-native-reanimated";
import Svg, { Ellipse, Path } from "react-native-svg";

import { Text } from "@/components/ui/Texto";
import { usePantallaCompacta } from "../estilos";
import { tiempoRestante } from "../logica/reglasMembresia";

/** Sin Premium: el contador en ceros */
const SIN_TIEMPO = { dias: 0, horas: 0, minutos: 0 };

/** Margen para que el cambio llegue ya pasado el minuto */
const MARGEN_MS = 50;
/** Lo que tarda una cifra en rodar a la siguiente (ms) */
const RODAR_MS = 420;

/** Alto de la línea de las cifras: normal y en pantallas bajas */
const ALTO_CIFRA = 49;
const ALTO_CIFRA_COMPACTA = 38;
/**
 * Ancho de cada cifra (todas miden igual con `tabular-nums`): fijo, porque mientras rueda la
 * cifra no ocupa lugar y el hueco se cerraría
 */
const ANCHO_CIFRA = 27;
const ANCHO_CIFRA_COMPACTA = 21;

/** La cifra nueva sube desde abajo y la anterior se va por arriba, como un odómetro */
function rodar(alto: number) {
  return {
    entra: new Keyframe({
      0: { opacity: 0, transform: [{ translateY: alto }] },
      100: { opacity: 1, transform: [{ translateY: 0 }] },
    }).duration(RODAR_MS),
    sale: new Keyframe({
      0: { opacity: 1, transform: [{ translateY: 0 }] },
      100: { opacity: 0, transform: [{ translateY: -alto }] },
    }).duration(RODAR_MS),
  };
}
const RODAR = rodar(ALTO_CIFRA);
const RODAR_COMPACTO = rodar(ALTO_CIFRA_COMPACTA);

/** Las hojas del laurel, a lo largo de su tallo (una curva de abajo hacia arriba) */
const TALLO = "M16 38 Q0 21 14 3";
const HOJAS = [0.14, 0.29, 0.44, 0.59, 0.74, 0.89].flatMap((t) => {
  // Punto y dirección de la curva en `t`
  const x = (1 - t) ** 2 * 16 + t * t * 14;
  const y = (1 - t) ** 2 * 38 + 2 * (1 - t) * t * 21 + t * t * 3;
  const angulo =
    (Math.atan2(
      2 * (1 - t) * -17 + 2 * t * -18,
      2 * (1 - t) * -16 + 2 * t * 14,
    ) *
      180) /
    Math.PI;
  // Una hoja hacia afuera y otra, más chica, hacia adentro
  return [
    { x, y, angulo: angulo - 38, largo: 3.8 },
    { x, y, angulo: angulo + 38, largo: 3 },
  ].map(({ angulo: a, largo, ...punto }) => ({
    cx: punto.x + Math.cos((a * Math.PI) / 180) * largo,
    cy: punto.y + Math.sin((a * Math.PI) / 180) * largo,
    angulo: a,
    largo,
  }));
});

/** Rama de laurel (la izquierda; la derecha es la misma, volteada) */
function Laurel({
  alto,
  color,
  volteado,
}: {
  alto: number;
  color: string;
  volteado?: boolean;
}) {
  return (
    <View style={volteado ? styles.volteado : undefined}>
      <Svg width={(alto * 24) / 40} height={alto} viewBox="0 0 24 40">
        <Path d={TALLO} stroke={color} strokeWidth={1.3} fill="none" />
        {HOJAS.map(({ cx, cy, angulo, largo }) => (
          <Ellipse
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            rx={largo}
            ry={largo * 0.42}
            fill={color}
            transform={`rotate(${angulo} ${cx} ${cy})`}
          />
        ))}
        {/* La hoja de la punta */}
        <Ellipse
          cx={14.6}
          cy={0.8}
          rx={1.6}
          ry={3.4}
          fill={color}
          transform="rotate(20 14.6 0.8)"
        />
      </Svg>
    </View>
  );
}

/** Una cifra: al cambiar, rueda hacia arriba */
function Cifra({
  valor,
  alto,
  compacto,
  color,
}: {
  valor: string;
  alto: number;
  compacto: boolean;
  color: string;
}) {
  const { entra, sale } = compacto ? RODAR_COMPACTO : RODAR;
  return (
    <View
      style={[
        styles.cifra,
        {
          height: alto,
          width: compacto ? ANCHO_CIFRA_COMPACTA : ANCHO_CIFRA,
        },
      ]}
    >
      <Animated.View
        key={valor}
        entering={entra}
        exiting={sale}
        style={styles.cifraRodando}
      >
        <Text
          style={[
            compacto ? styles.numeroCompacto : styles.numero,
            styles.centrado,
            { lineHeight: alto, color },
          ]}
        >
          {valor}
        </Text>
      </Animated.View>
    </View>
  );
}

/**
 * Lo que le falta al Premium para vencer: "12:05:38" en grande (días, horas, minutos), entre dos
 * ramas de laurel, con el nombre de cada parte debajo. Cada cifra rueda al cambiar; se actualiza
 * justo al cambiar cada minuto. En pantallas bajas, todo un poco más chico. Sin Premium
 * (`venceEn` null) va en ceros y opaco, con otro título.
 */
export function ContadorVencimiento({
  venceEn,
  isDark,
}: {
  /** Cuándo vence (ms); `null` si no tiene Premium */
  venceEn: number | null;
  isDark: boolean;
}) {
  const compacto = usePantallaCompacta();
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    // Sin Premium no hay nada que contar
    if (venceEn === null) return;
    const espera = 60_000 - (Date.now() % 60_000) + MARGEN_MS;
    const temporizador = setTimeout(() => setAhora(Date.now()), espera);
    return () => clearTimeout(temporizador);
  }, [ahora, venceEn]);

  const { dias, horas, minutos } =
    venceEn === null ? SIN_TIEMPO : tiempoRestante(venceEn, ahora);
  const partes = [
    { valor: dias, nombre: dias === 1 ? "DÍA" : "DÍAS" },
    { valor: horas, nombre: horas === 1 ? "HORA" : "HORAS" },
    { valor: minutos, nombre: "MIN" },
  ];
  const colores = isDark
    ? {
        numero: "#FFFFFF",
        nombre: "rgba(255,255,255,0.6)",
        laurel: "rgba(255,255,255,0.45)",
      }
    : { numero: "#101010", nombre: "#8A8F98", laurel: "#B5BAC2" };
  const alto = compacto ? ALTO_CIFRA_COMPACTA : ALTO_CIFRA;

  return (
    <View
      accessible
      accessibilityLabel={
        venceEn === null
          ? "Aún no tienes Premium"
          : `Tu Premium vence en ${dias} días, ${horas} horas y ${minutos} minutos`
      }
      style={styles.contenedor}
    >
      <Text style={[styles.titulo, { color: colores.nombre }]}>
        {venceEn === null ? "Aún no tienes Premium" : "Tu Premium vence en"}
      </Text>
      <View style={[styles.fila, venceEn === null && styles.apagado]}>
        <Laurel alto={alto + 14} color={colores.laurel} />
        {partes.map(({ valor, nombre }, i) => (
          <Fragment key={nombre}>
            {i > 0 ? (
              <Text
                style={[
                  compacto ? styles.numeroCompacto : styles.numero,
                  styles.dosPuntos,
                  { lineHeight: alto, color: colores.numero },
                ]}
              >
                :
              </Text>
            ) : null}
            <View style={styles.parte}>
              <View style={styles.cifras}>
                {String(valor)
                  .padStart(2, "0")
                  .split("")
                  .map((cifra, j) => (
                    <Cifra
                      // La posición, no el valor: así cada lugar rueda al cambiar
                      key={j}
                      valor={cifra}
                      alto={alto}
                      compacto={compacto}
                      color={colores.numero}
                    />
                  ))}
              </View>
              <Text style={[styles.nombre, { color: colores.nombre }]}>
                {nombre}
              </Text>
            </View>
          </Fragment>
        ))}
        <Laurel alto={alto + 14} color={colores.laurel} volteado />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: "center", gap: 4, paddingBottom: 4 },
  titulo: {
    fontFamily: "Inter_500Medium",
    fontSize: 12.5,
  },
  fila: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  parte: { alignItems: "center" },
  cifras: { flexDirection: "row" },
  // Recorta la cifra que rueda
  cifra: { overflow: "hidden" },
  // Encima del lugar de la cifra: la que entra y la que sale quedan en el mismo sitio
  cifraRodando: { position: "absolute", left: 0, right: 0, top: 0 },
  centrado: { textAlign: "center" },
  // Cifras del mismo ancho: no bailan al cambiar
  numero: {
    fontFamily: "Inter_500Medium",
    fontSize: 43,
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  numeroCompacto: {
    fontFamily: "Inter_500Medium",
    fontSize: 33,
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  dosPuntos: { marginTop: -2 },
  nombre: {
    fontFamily: "Inter_500Medium",
    fontSize: 9.5,
    letterSpacing: 1,
  },
  volteado: { transform: [{ scaleX: -1 }] },
  // Sin Premium: los ceros y los laureles, opacos
  apagado: { opacity: 0.35 },
});
