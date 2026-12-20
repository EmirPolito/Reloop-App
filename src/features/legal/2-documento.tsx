import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { coloresLegal } from "./estilos";
import type { DocumentoLegal } from "./logica/textosLegales";

/**
 * El texto del documento: la fecha de actualización y cada apartado con su título, párrafos y
 * puntos. Son piezas sueltas: el hueco entre ellas lo pone el scroll de la pantalla.
 */
export function TextoDocumento({
  documento,
  comoCreditos,
}: {
  documento: DocumentoLegal;
  /** Más aire entre párrafos, para leerlo por partes */
  comoCreditos: boolean;
}) {
  const { isDark } = useAppTheme();
  const { texto, suave } = coloresLegal(isDark);
  return (
    <>
      {documento.actualizado ? (
        <Text style={[styles.actualizado, { color: suave }]}>
          {documento.actualizado}
        </Text>
      ) : null}
      {documento.secciones.map((seccion) => (
        <View
          key={seccion.titulo}
          style={[styles.seccion, comoCreditos ? styles.seccionCreditos : null]}
        >
          <Text
            accessibilityRole="header"
            style={[styles.seccionTitulo, { color: texto }]}
          >
            {seccion.titulo}
          </Text>
          {seccion.parrafos.map((parrafo) => (
            <Text key={parrafo} style={[styles.parrafo, { color: suave }]}>
              {parrafo}
            </Text>
          ))}
          {seccion.puntos ? (
            <View style={styles.puntos}>
              {seccion.puntos.map((punto) => (
                <View key={punto} style={styles.punto}>
                  <View style={[styles.vineta, { backgroundColor: suave }]} />
                  <Text
                    style={[
                      styles.parrafo,
                      styles.textoPunto,
                      { color: texto },
                    ]}
                  >
                    {punto}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  actualizado: { fontFamily: "Inter_400Regular", fontSize: 13 },
  seccion: { gap: 6 },
  // Créditos: más aire entre párrafos, para leerlo por partes
  seccionCreditos: { gap: 10 },
  puntos: { gap: 8, marginTop: 4 },
  punto: { flexDirection: "row", alignItems: "center", gap: 10 },
  vineta: { width: 5, height: 5, borderRadius: 2.5 },
  textoPunto: { flex: 1 },
  seccionTitulo: { fontFamily: "Inter_600SemiBold", fontSize: 15.5 },
  parrafo: { fontFamily: "Inter_400Regular", fontSize: 14.5, lineHeight: 21 },
});
