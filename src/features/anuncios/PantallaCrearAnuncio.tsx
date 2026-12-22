import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { conSalida } from "@/components/salidaModulo";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { PrimaryButton } from "@/components/ui/Botones";
import { FuenteTexto, Text, TextInput } from "@/components/ui/Texto";
import { MAX_CONTENT_WIDTH } from "@/constants/medidas";
import { useAvisos } from "@/features/avisos/logica/ProveedorAvisos";
import { CabeceraLegal } from "@/features/legal/1-cabecera";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useIsPremium } from "@/features/premium/hooks/useMembresia";
import { useAnunciosRestantes } from "./hooks/useAnuncios";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { useImagePicker } from "@/hooks/useSelectorImagen";
import { uploadImage } from "@/lib/cloudinary";
import { showAlert, showErrorAlert } from "@/utils/alertas";
import { TarjetaAnuncio } from "./components/TarjetaAnuncio";
import {
  BORRADOR_VACIO,
  LARGO_DESCRIPCION,
  LARGO_LINK,
  LARGO_TITULO,
  ANUNCIOS_POR_MES,
  renovacionAnuncios,
  validarAnuncio,
  type BorradorAnuncio,
} from "./logica/reglasAnuncio";
import { crearAnuncio } from "./logica/repositorioAnuncios";

const MARGEN = 20;

/**
 * Crear un anuncio (solo Premium): la imagen de fondo, el título, la descripción y el link a
 * donde lleva tocarlo. Arriba se ve cómo quedará en el inicio.
 */
export function PantallaCrearAnuncio() {
  const { styles, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { uid } = useSessionUser();
  const premium = useIsPremium(uid);
  const restantes = useAnunciosRestantes(uid);
  const { back, navigate, openPremium, openUserProfile } = useNavegacion();
  const { mostrar } = useAvisos();
  const { isPicking, pickCoverImage } = useImagePicker();
  const [borrador, setBorrador] = useState<BorradorAnuncio>(BORRADOR_VACIO);
  const [publicando, setPublicando] = useState(false);
  // El encabezado flota sobre el contenido; al hacer scroll aparece su neblina
  const [altoCabecera, setAltoCabecera] = useState(0);
  const desplazado = useSharedValue(0);
  const alHacerScroll = useAnimatedScrollHandler({
    onScroll: (event) => desplazado.set(event.contentOffset.y),
  });
  const cabecera = (
    <CabeceraLegal
      titulo="Crear anuncio"
      alto={altoCabecera}
      desplazado={desplazado}
      suave
      onLayout={(e) => setAltoCabecera(e.nativeEvent.layout.height)}
      onVolver={() => conSalida(back)}
    />
  );

  const ancho = Math.min(width, MAX_CONTENT_WIDTH) - MARGEN * 2;
  const colorTexto = isDark ? "#F5F5F5" : "#171717";
  const colorSuave = isDark ? "#A1A1AA" : "#828690";

  function cambiar(cambio: Partial<BorradorAnuncio>) {
    setBorrador((actual) => ({ ...actual, ...cambio }));
  }

  async function elegirFoto() {
    const foto = await pickCoverImage();
    if (foto) cambiar({ foto });
  }

  async function publicar() {
    // Ya usó los de este mes (también se avisa al elegir qué crear)
    if (restantes === 0) {
      showAlert(
        `Ya usaste tus ${ANUNCIOS_POR_MES} anuncios de este mes`,
        `Se renuevan el ${renovacionAnuncios(Date.now())}.`,
      );
      return;
    }
    const resultado = validarAnuncio(borrador);
    if (!resultado.valido) {
      showAlert(resultado.titulo, resultado.mensaje);
      return;
    }
    setPublicando(true);
    try {
      const imagenUrl = await uploadImage(resultado.foto);
      await crearAnuncio({ ownerId: uid, imagenUrl, ...resultado.datos });
      mostrar({
        tipo: "exito",
        titulo: "Anuncio publicado",
        descripcion: "Ya se ve en el inicio.",
      });
      navigate("home");
    } catch (error) {
      // Rechazado por las reglas: no es la conexión (Premium vencido o reglas sin publicar)
      if ((error as { code?: string } | null)?.code === "permission-denied") {
        console.warn("Anuncio rechazado por las reglas", error);
        showAlert(
          "No se pudo publicar el anuncio",
          "No tienes permiso para anunciar. Revisa que tu Premium siga vigente.",
        );
      } else {
        showErrorAlert("No se pudo publicar el anuncio", error);
      }
    } finally {
      setPublicando(false);
    }
  }

  if (!premium) {
    return (
      <FuenteTexto.Provider value="inter">
        <View style={styles.fill}>
          <View
            style={[estilos.soloPremium, { paddingTop: altoCabecera + 12 }]}
          >
            <Text style={[estilos.tituloPremium, { color: colorTexto }]}>
              Los anuncios son de Premium
            </Text>
            <Text style={[estilos.textoPremium, { color: colorSuave }]}>
              Con Reloop Premium puedes anunciarte en el inicio, con tu imagen y
              un link a tu página.
            </Text>
            <PrimaryButton label="Ver Premium" onPress={openPremium} />
          </View>
          {cabecera}
        </View>
      </FuenteTexto.Provider>
    );
  }

  // La vista previa necesita algo que mostrar mientras se escribe
  const vistaPrevia = borrador.foto
    ? {
        id: "vista-previa",
        ownerId: uid,
        titulo: borrador.titulo.trim() || "Título del anuncio",
        descripcion: borrador.descripcion.trim(),
        link: "",
        imagenUrl: borrador.foto,
        creadoEn: 0,
      }
    : null;

  return (
    <FuenteTexto.Provider value="inter">
      <View style={styles.fill}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Animated.ScrollView
            onScroll={alHacerScroll}
            scrollEventThrottle={16}
            contentContainerStyle={[
              estilos.contenido,
              {
                paddingTop: altoCabecera + 12,
                paddingBottom: insets.bottom + 32,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {vistaPrevia ? (
              <View>
                <TarjetaAnuncio
                  anuncio={vistaPrevia}
                  ancho={ancho}
                  onAbrirPerfil={openUserProfile}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cambiar la imagen"
                  disabled={isPicking}
                  onPress={() => void elegirFoto()}
                  style={estilos.cambiarFoto}
                >
                  <Ionicons name="image-outline" size={16} color="#FFFFFF" />
                  <Text style={estilos.textoCambiarFoto}>Cambiar</Text>
                </Pressable>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Elegir la imagen de fondo"
                disabled={isPicking}
                onPress={() => void elegirFoto()}
                style={[
                  estilos.elegirFoto,
                  {
                    height: Math.round(ancho * 0.66),
                    borderColor: isDark ? "#3F3F46" : "#D4D4D8",
                  },
                ]}
              >
                <Ionicons name="image-outline" size={30} color={colorSuave} />
                <Text style={[estilos.textoElegir, { color: colorSuave }]}>
                  Elige la imagen de fondo
                </Text>
              </Pressable>
            )}

            <Text style={[styles.createFieldLabel, estilos.etiqueta]}>
              Título
            </Text>
            <TextInput
              accessibilityLabel="Título del anuncio"
              value={borrador.titulo}
              onChangeText={(titulo) => cambiar({ titulo })}
              placeholder="Ej. Clases de inglés"
              placeholderTextColor={colorSuave}
              maxLength={LARGO_TITULO}
              style={styles.input}
            />

            <Text style={[styles.createFieldLabel, estilos.etiqueta]}>
              Descripción (opcional)
            </Text>
            <TextInput
              accessibilityLabel="Descripción del anuncio, opcional"
              value={borrador.descripcion}
              onChangeText={(descripcion) => cambiar({ descripcion })}
              placeholder="Lo que ofreces en pocas palabras"
              placeholderTextColor={colorSuave}
              maxLength={LARGO_DESCRIPCION}
              multiline
              style={[styles.input, styles.descriptionInput]}
            />

            <Text style={[styles.createFieldLabel, estilos.etiqueta]}>
              Link del anuncio
            </Text>
            <TextInput
              accessibilityLabel="Link a donde lleva el anuncio"
              value={borrador.link}
              onChangeText={(link) => cambiar({ link })}
              placeholder="Ej. instagram.com/tu_cuenta"
              placeholderTextColor={colorSuave}
              maxLength={LARGO_LINK}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.input}
            />

            {/* Redondo y negro (blanco en modo oscuro), con texto en semibold */}
            <Pressable
              accessibilityRole="button"
              disabled={publicando || isPicking}
              onPress={() => void publicar()}
              style={({ pressed }) => [
                styles.primaryButton,
                estilos.boton,
                { backgroundColor: isDark ? "#FFFFFF" : "#111111" },
                pressed && styles.pressed,
                (publicando || isPicking) && styles.disabledButton,
              ]}
            >
              <Text
                style={[
                  estilos.textoBoton,
                  { color: isDark ? "#111111" : "#FFFFFF" },
                ]}
              >
                {publicando ? "Publicando..." : "Publicar anuncio"}
              </Text>
            </Pressable>
          </Animated.ScrollView>
        </KeyboardAvoidingView>
        {cabecera}
      </View>
    </FuenteTexto.Provider>
  );
}

const estilos = StyleSheet.create({
  contenido: {
    width: "100%",
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: MARGEN,
  },
  elegirFoto: {
    borderRadius: 26,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  textoElegir: { fontFamily: "Inter_500Medium", fontSize: 14 },
  cambiarFoto: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  textoCambiarFoto: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: "#FFFFFF",
  },
  etiqueta: { marginTop: 18 },
  boton: { marginTop: 28, borderRadius: 999 },
  textoBoton: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  soloPremium: { padding: 24, gap: 12 },
  tituloPremium: { fontFamily: "Inter_700Bold", fontSize: 20 },
  textoPremium: {
    fontFamily: "Inter_400Regular",
    fontSize: 14.5,
    lineHeight: 20,
  },
});
