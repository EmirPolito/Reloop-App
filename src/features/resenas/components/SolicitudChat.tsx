import { useRef, useState, type ComponentRef } from "react";
import { Keyboard, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  FadeInDown,
  LinearTransition,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { anchoTarjetaChat } from "@/features/chats/logica/anchoMensaje";
import { EASE_OUT_CUBIC } from "@/constants/animaciones";
import { INTER } from "@/features/perfil/editar/editarTema";
import { useNotificar } from "@/features/notificaciones/hooks/useNotificar";
import { useProfile } from "@/features/perfil/logica/ProveedorPerfil";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text, TextInput } from "@/components/ui/Texto";
import { showErrorAlert } from "@/utils/alertas";
import {
  LARGO_RESENA,
  faltanteResena,
  type SolicitudCalificacion,
} from "../logica/formatoResena";
import { enviarResena } from "../logica/repositorioResenas";
import { Estrellas } from "./Estrellas";

/** Lo más ancha que se pone la tarjeta en pantallas grandes */
const ANCHO_MAX = 340;
const CAMBIO_ALTURA = LinearTransition.duration(260).easing(EASE_OUT_CUBIC);

const limitar = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** Medidas de la tarjeta según su ancho: en un iPhone de 375 queda de ~258 */
function medidas(ancho: number) {
  const k = limitar(ancho / 280, 0.92, 1.1);
  const fuente = (n: number) => Math.round(n * k * 2) / 2;
  const relleno = Math.round(16 * k);
  const hueco = Math.round(7 * k);
  const etiqueta = fuente(13.5);
  // Lo que queda para las estrellas junto a la palabra más larga ("Sin calificar")
  const libre = ancho - relleno * 2 - (etiqueta * 6.2 + 10);
  const estrella = Math.floor(limitar((libre - hueco * 4) / 5, 20, 30));
  return { k, fuente, relleno, hueco, etiqueta, estrella };
}

function colores(isDark: boolean) {
  return isDark
    ? {
        // Como los mensajes recibidos (`BurbujaMensaje`)
        tarjeta: "#2A2B32",
        texto: "#F5F5F5",
        suave: "#A3A3A3",
        apagada: "#5A5B63",
        linea: "rgba(255,255,255,0.08)",
        placeholder: "#737373",
        boton: "#F5F5F5",
        botonTexto: "#111827",
      }
    : {
        // Como los mensajes recibidos (`BurbujaMensaje`)
        tarjeta: "#F0F0F2",
        texto: "#111827",
        suave: "#6B7280",
        apagada: "#D1D5DB",
        linea: "#E2E3E8",
        placeholder: "#9CA3AF",
        boton: "#111827",
        botonTexto: "#FFFFFF",
      };
}

/**
 * El mensaje con el que el vendedor pide una calificación, como lo ve quien compró: elige las
 * estrellas y, si quiere, deja un comentario. Al enviarla avisa con `onEnviar` dónde está el
 * botón (en la ventana): ahí nace la ola de la pantalla, y la conversación oculta la solicitud
 * cuando la ola termina. Todo se mide con el ancho que deja el chat. El vendedor no ve este
 * mensaje.
 */
export function SolicitudChat({
  solicitud,
  hora,
  onEnviar,
}: {
  solicitud: SolicitudCalificacion;
  hora: string;
  onEnviar?: (origen: { x: number; y: number }) => void;
}) {
  const { isDark } = useAppTheme();
  const c = colores(isDark);
  const { width, height } = useWindowDimensions();
  const { uid } = useSessionUser();
  const { profile } = useProfile();
  const notificar = useNotificar();
  const [estrellas, setEstrellas] = useState(0);
  const [texto, setTexto] = useState("");
  const [foco, setFoco] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const botonRef = useRef<ComponentRef<typeof View>>(null);
  const listo = !faltanteResena({ estrellas, texto }) && !enviando;

  function enviar() {
    if (!listo) return;
    Keyboard.dismiss();
    setEnviando(true);
    const mandar = (origen: { x: number; y: number }) => {
      // La ola arranca antes de guardar: al guardarse, la solicitud ya está cubierta
      onEnviar?.(origen);
      enviarResena(
        solicitud.productoId,
        { id: uid, nombre: profile.name },
        { estrellas, texto },
      )
        .then((vendedorId) => {
          if (!vendedorId) return;
          notificar(vendedorId, {
            type: "resena",
            productId: solicitud.productoId,
            productName: solicitud.producto.slice(0, 40),
          });
        })
        .catch((error) =>
          showErrorAlert("No se pudo mandar la calificación", error),
        )
        .finally(() => setEnviando(false));
    };
    const boton = botonRef.current;
    if (!boton) return mandar({ x: width / 2, y: height / 2 });
    boton.measureInWindow((x, y, w, h) =>
      mandar({ x: x + w / 2, y: y + h / 2 }),
    );
  }

  const ancho = Math.min(anchoTarjetaChat(width), ANCHO_MAX);
  const m = medidas(ancho);

  return (
    <Animated.View layout={CAMBIO_ALTURA} style={styles.marco}>
      <View
        style={[
          styles.tarjeta,
          {
            width: ancho,
            padding: m.relleno,
            gap: Math.round(12 * m.k),
            backgroundColor: c.tarjeta,
          },
        ]}
      >
        <Text style={[INTER.bold, { color: c.texto, fontSize: m.fuente(16) }]}>
          ¿Qué te pareció el producto?
        </Text>
        <Estrellas
          valor={estrellas}
          // Tocar la primera cuando es la única elegida la apaga
          onChange={(valor) =>
            setEstrellas(valor === 1 && estrellas === 1 ? 0 : valor)
          }
          tamano={m.estrella}
          hueco={m.hueco}
          mostrarEtiqueta
          colorApagada={c.apagada}
          colorEtiqueta={c.suave}
          tamanoEtiqueta={m.etiqueta}
        />

        {estrellas > 0 ? (
          <Animated.View
            entering={FadeInDown.duration(260).easing(EASE_OUT_CUBIC)}
            style={{ gap: Math.round(10 * m.k) }}
          >
            <View style={[styles.linea, { backgroundColor: c.linea }]} />
            <Text
              style={[INTER.medium, { color: c.texto, fontSize: m.fuente(13) }]}
            >
              ¿Quieres agregar un comentario? (Opcional)
            </Text>
            <TextInput
              accessibilityLabel="Tu comentario"
              value={texto}
              onChangeText={setTexto}
              onFocus={() => setFoco(true)}
              onBlur={() => setFoco(false)}
              placeholder="Cuéntale a otros qué te pareció..."
              placeholderTextColor={c.placeholder}
              multiline
              maxLength={LARGO_RESENA}
              // Sin el subrayado rojo de ortografía mientras se escribe (se ve como un error)
              spellCheck={false}
              textAlignVertical="top"
              style={[
                INTER.regular,
                styles.input,
                {
                  minHeight: Math.round(80 * m.k),
                  padding: Math.round(11 * m.k),
                  fontSize: m.fuente(13.5),
                  color: c.texto,
                  borderColor: foco ? c.texto : c.apagada,
                },
              ]}
            />
            <View ref={botonRef} collapsable={false} style={styles.filaBoton}>
              <PressableScale
                accessibilityRole="button"
                accessibilityState={{ disabled: !listo }}
                disabled={!listo}
                onPress={enviar}
                scaleTo={0.97}
                style={[
                  styles.boton,
                  {
                    height: Math.round(40 * m.k),
                    paddingHorizontal: Math.round(18 * m.k),
                    backgroundColor: c.boton,
                    opacity: listo ? 1 : 0.45,
                  },
                ]}
              >
                <Text
                  style={[
                    INTER.semibold,
                    { color: c.botonTexto, fontSize: m.fuente(13.5) },
                  ]}
                >
                  {enviando ? "Enviando…" : "Enviar calificación"}
                </Text>
              </PressableScale>
            </View>
          </Animated.View>
        ) : null}

        <Text
          style={[
            INTER.regular,
            styles.hora,
            { color: c.suave, fontSize: m.fuente(11) },
          ]}
        >
          {hora}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  marco: { marginVertical: 5, alignSelf: "flex-start" },
  // Como los demás mensajes: sin borde ni sombra, con las esquinas del recorte de la burbuja
  tarjeta: { borderRadius: 18, overflow: "hidden" },
  linea: { height: 1, marginVertical: 2 },
  input: { borderRadius: 12, borderWidth: 1 },
  filaBoton: { alignItems: "flex-end" },
  boton: {
    borderRadius: 9999,
    alignItems: "center",
    justifyContent: "center",
  },
  hora: { alignSelf: "flex-end", marginTop: -6 },
});
