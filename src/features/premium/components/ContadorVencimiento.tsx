import { Fragment, useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";

import { Text } from "@/components/ui/Texto";
import { tiempoRestante } from "../logica/reglasMembresia";

/**
 * Debajo de esta altura la pantalla (sin scroll) no tiene espacio: va en una sola línea, con la
 * unidad junto a cada número (iPhone SE y parecidos)
 */
const ALTO_PANTALLA_COMPACTA = 740;
/** Margen para que el cambio llegue ya pasado el minuto */
const MARGEN_MS = 50;

/**
 * Lo que le falta al Premium para vencer: días | horas | minutos, con una línea entre cada uno.
 * Se actualiza justo al cambiar cada minuto. En pantallas bajas va en una sola línea.
 */
export function ContadorVencimiento({
  venceEn,
  isDark,
}: {
  /** Cuándo vence (ms) */
  venceEn: number;
  isDark: boolean;
}) {
  const { height } = useWindowDimensions();
  const compacto = height < ALTO_PANTALLA_COMPACTA;
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const espera = 60_000 - (Date.now() % 60_000) + MARGEN_MS;
    const temporizador = setTimeout(() => setAhora(Date.now()), espera);
    return () => clearTimeout(temporizador);
  }, [ahora]);

  const { dias, horas, minutos } = tiempoRestante(venceEn, ahora);
  const partes = [
    { valor: dias, nombre: dias === 1 ? "DÍA" : "DÍAS" },
    { valor: horas, nombre: horas === 1 ? "HORA" : "HORAS" },
    { valor: minutos, nombre: "MIN" },
  ];
  const colores = isDark
    ? {
        numero: "#FFFFFF",
        nombre: "rgba(255,255,255,0.6)",
        linea: "rgba(255,255,255,0.16)",
      }
    : { numero: "#101010", nombre: "#8A8F98", linea: "#E3E6EB" };

  return (
    <View
      accessible
      accessibilityLabel={`Tu Premium vence en ${dias} días, ${horas} horas y ${minutos} minutos`}
      style={compacto ? styles.contenedorCompacto : styles.contenedor}
    >
      <Text style={[styles.titulo, { color: colores.nombre }]}>
        {compacto ? "Vence en" : "Tu Premium vence en"}
      </Text>
      <View style={styles.fila}>
        {partes.map(({ valor, nombre }, i) => (
          <Fragment key={nombre}>
            {i > 0 ? (
              <View
                style={[
                  compacto ? styles.lineaCompacta : styles.linea,
                  { backgroundColor: colores.linea },
                ]}
              />
            ) : null}
            <View style={compacto ? styles.parteCompacta : styles.parte}>
              <Text
                style={[
                  compacto ? styles.numeroCompacto : styles.numero,
                  { color: colores.numero },
                ]}
              >
                {String(valor).padStart(2, "0")}
              </Text>
              <Text style={[styles.nombre, { color: colores.nombre }]}>
                {nombre}
              </Text>
            </View>
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { alignItems: "center", gap: 8, paddingBottom: 4 },
  titulo: {
    fontFamily: "Inter_500Medium",
    fontSize: 12.5,
  },
  fila: { flexDirection: "row", alignItems: "center" },
  parte: { width: 86, alignItems: "center", gap: 2 },
  // Cifras del mismo ancho: no bailan al cambiar
  numero: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  nombre: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 10.5,
    letterSpacing: 1,
  },
  linea: { width: 1, height: 34 },
  // Una sola línea: "Vence en  12 DÍAS | 05 HORAS | 38 MIN"
  contenedorCompacto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  parteCompacta: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
    paddingHorizontal: 10,
  },
  numeroCompacto: {
    fontFamily: "Inter_700Bold",
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  lineaCompacta: { width: 1, height: 16 },
});
