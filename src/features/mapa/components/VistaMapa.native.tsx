import { useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";

import { Text } from "@/components/ui/Texto";
import { BotonAccion, coloresMapa } from "./components/piezasMapa";
import {
  estadoDePagina,
  FONDO_MAPA,
  lngLat,
  PAGINA_MAPA,
  type MensajeMapa,
} from "./logica/paginaMapa";
import type { PropsVistaMapa } from "./logica/tiposVista";

/** Dirección propia de la página: solo le da un origen seguro, no se visita */
const ORIGEN = "https://mapa.reloop.invalid/";
const FUENTE = { html: PAGINA_MAPA, baseUrl: ORIGEN };

/**
 * Mapa del campus con MapLibre dentro de una WebView (el mismo en iPhone y Android): así funciona
 * en Expo Go, sin compilar la app. La página está en `paginaMapa.ts`.
 */
export function VistaMapa({
  personas,
  yo,
  seleccionada,
  onSeleccionar,
  rutas,
  zona,
  margenSuperior,
  margenInferior,
  isDark,
  controlRef,
}: PropsVistaMapa) {
  const web = useRef<WebView<object>>(null);
  // La página ya cargó y puede recibir datos
  const [cargada, setCargada] = useState(false);
  const [fallo, setFallo] = useState(false);
  // Cambia para volver a montar la página desde cero
  const [intento, setIntento] = useState(0);

  const ordenEstado = useMemo(
    () =>
      `actualizar(${JSON.stringify(
        estadoDePagina({ personas, yo, seleccionada, rutas, zona, margenSuperior, isDark }),
      )});true;`,
    [personas, yo, seleccionada, rutas, zona, margenSuperior, isDark],
  );
  useEffect(() => {
    if (cargada) web.current?.injectJavaScript(ordenEstado);
  }, [cargada, ordenEstado]);

  useImperativeHandle(
    controlRef,
    () => ({
      centrarEn: (coordenada) =>
        web.current?.injectJavaScript(`centrarEn(${JSON.stringify(lngLat(coordenada))});true;`),
      verCampus: () => web.current?.injectJavaScript("verCampus();true;"),
      encuadrar: (puntos) => {
        if (puntos.length === 0) return;
        const lngs = puntos.map((p) => p.longitude);
        const lats = puntos.map((p) => p.latitude);
        const caja = [
          [Math.min(...lngs), Math.min(...lats)],
          [Math.max(...lngs), Math.max(...lats)],
        ];
        const margen = {
          // Más el radio del avatar, para que se vea entero
          top: margenSuperior + 36,
          bottom: margenInferior + 44,
          left: 60,
          right: 60,
        };
        web.current?.injectJavaScript(
          `encuadrar(${JSON.stringify(caja)},${JSON.stringify(margen)});true;`,
        );
      },
    }),
    [margenSuperior, margenInferior],
  );

  const reintentar = () => {
    setCargada(false);
    setFallo(false);
    setIntento((n) => n + 1);
  };

  const alMensaje = (mensaje: MensajeMapa) => {
    if (mensaje.tipo === "listo") setFallo(false);
    else if (mensaje.tipo === "error") setFallo(true);
    else if (mensaje.tipo === "persona") onSeleccionar(mensaje.uid);
    else onSeleccionar(null);
  };

  const fondo = isDark ? FONDO_MAPA.oscuro : FONDO_MAPA.claro;
  const colores = coloresMapa(isDark);

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: fondo }]}>
      <WebView<object>
        key={intento}
        ref={web}
        source={FUENTE}
        originWhitelist={["*"]}
        onLoadEnd={() => setCargada(true)}
        onMessage={(evento) =>
          alMensaje(JSON.parse(evento.nativeEvent.data) as MensajeMapa)
        }
        // Los enlaces (los créditos del mapa) se abren en el navegador
        onShouldStartLoadWithRequest={({ url }) => {
          if (url.startsWith(ORIGEN) || url.startsWith("about:")) return true;
          if (url.startsWith("https://")) void Linking.openURL(url);
          return false;
        }}
        // El teléfono puede cerrar la página si le falta memoria
        onContentProcessDidTerminate={reintentar}
        onRenderProcessGone={reintentar}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        style={estilos.web}
      />
      {fallo ? (
        <View style={[estilos.fallo, { backgroundColor: fondo }]}>
          <Text style={[estilos.falloTexto, { color: colores.texto }]}>
            No se pudo cargar el mapa. Revisa tu conexión.
          </Text>
          <View style={estilos.falloBoton}>
            <BotonAccion texto="Reintentar" isDark={isDark} onPress={reintentar} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  web: { flex: 1, backgroundColor: "transparent" },
  fallo: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 16,
  },
  falloTexto: { fontFamily: "Inter_600SemiBold", fontSize: 15, textAlign: "center" },
  falloBoton: { flexDirection: "row", alignSelf: "stretch" },
});
