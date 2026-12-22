import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { categoryPriceMode } from "@/features/marketplace/logica/reglasPublicacion";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useAnunciosRestantes } from "@/features/anuncios/hooks/useAnuncios";
import { useIsPremium } from "@/features/premium/hooks/useMembresia";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { CabeceraLegal } from "@/features/legal/1-cabecera";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { FuenteTexto, Text, TextInput } from "@/components/ui/Texto";
import { useImagePicker } from "@/hooks/useSelectorImagen";
import {
  EMPTY_DRAFT,
  LARGO_UBICACION,
  MAX_FOTOS,
  MAX_OPCIONES,
  nuevaOpcion,
  opcionVacia,
  usesOptions,
  type DraftOption,
  type ProductDraft,
} from "./logica/reglasBorrador";
import { ElegirQueCrear } from "./0-elegir";
import { FotosPublicacion, type OrigenFoto } from "./1-fotos";
import { usePublishProduct } from "./hooks/usePublicarPublicacion";
import { ProductosPublicacion } from "./2-productos";

export function PantallaCrearPublicacion() {
  const { styles, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { navigate, openCreateAd, openPremium } = useNavegacion();
  // La opción de anuncio: bloqueada sin Premium; con Premium, los que le quedan este mes
  const { uid } = useSessionUser();
  const premium = useIsPremium(uid);
  const restantes = useAnunciosRestantes(uid);
  const { isPicking, pickSquareImage, pickPostImages, takeSquarePhoto } =
    useImagePicker();
  const { publish, publishing } = usePublishProduct();
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [step, setStep] = useState<"category" | "details">("category");
  // Productos: un acordeón cerrado al principio
  const [productosAbiertos, setProductosAbiertos] = useState(false);

  // El encabezado flota sobre el contenido; al hacer scroll aparece su neblina
  const [altoCabecera, setAltoCabecera] = useState(0);
  const desplazado = useSharedValue(0);
  const alHacerScroll = useAnimatedScrollHandler({
    onScroll: (event) => desplazado.set(event.contentOffset.y),
  });

  function cambiarPaso(paso: "category" | "details") {
    desplazado.set(0);
    setStep(paso);
  }

  const placeholderColor = isDark ? "#B3AEC0" : "#828690";

  function updateDraft(patch: Partial<ProductDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
  }

  const conProductos = usesOptions(draft.category);
  // Solo cuentan los productos que ya tienen algo escrito (el de ejemplo vacío no)
  const conOpciones =
    conProductos && draft.options.some((opcion) => !opcionVacia(opcion));

  /** Abre o cierra los productos; al abrirlos por primera vez ya hay uno listo para llenar */
  function alternarProductos() {
    if (!productosAbiertos && draft.options.length === 0) {
      updateDraft({ options: [nuevaOpcion()] });
    }
    setProductosAbiertos((abierto) => !abierto);
  }

  /**
   * Pone la foto en ese cuadro: si ya tenía, la cambia; si no, agrega al final. De la galería,
   * en un cuadro vacío se pueden elegir varias de golpe (las que quepan).
   */
  async function elegirFoto(indice: number, origen: OrigenFoto) {
    const cambiar = indice < draft.photos.length;
    const uris =
      origen === "camara"
        ? [await takeSquarePhoto()].filter((uri): uri is string => !!uri)
        : await pickPostImages(cambiar ? 1 : MAX_FOTOS - draft.photos.length);
    if (uris.length === 0) return;
    setDraft((current) => {
      const photos =
        indice < current.photos.length
          ? current.photos.map((foto, i) => (i === indice ? uris[0] : foto))
          : [...current.photos, ...uris];
      return { ...current, photos: photos.slice(0, MAX_FOTOS) };
    });
  }

  function cambiarOpcion(key: string, cambio: Partial<DraftOption>) {
    setDraft((current) => ({
      ...current,
      options: current.options.map((o) =>
        o.key === key ? { ...o, ...cambio } : o,
      ),
    }));
  }

  async function elegirFotoOpcion(key: string) {
    const uri = await pickSquareImage();
    if (uri) cambiarOpcion(key, { photo: uri });
  }

  async function handlePublish() {
    if (publishing) return;
    if (await publish(draft)) {
      setDraft(EMPTY_DRAFT);
      cambiarPaso("category");
      setProductosAbiertos(false);
    }
  }

  return (
    // Todo el módulo de crear con Inter (en lugar de Poppins)
    <FuenteTexto.Provider value="inter">
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Animated.ScrollView
          // Cada paso empieza desde arriba
          key={step}
          onScroll={alHacerScroll}
          scrollEventThrottle={16}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.createContent,
            // Sin barra de navegación en esta pantalla: abajo solo la zona segura y un margen. Al
            // elegir qué crear, lo justo para que la última tarjeta no toque la raya del iPhone
            {
              paddingTop: altoCabecera,
              paddingBottom:
                step === "category"
                  ? Math.max(insets.bottom - 10, 16)
                  : insets.bottom + 24,
            },
          ]}
        >
          {step === "category" ? (
            <ElegirQueCrear
              onElegir={(id) => {
                updateDraft({ category: id });
                cambiarPaso("details");
              }}
              onAnuncio={openCreateAd}
              onPremium={openPremium}
              premium={premium}
              restantes={restantes}
            />
          ) : (
            <>
              <View style={[styles.createSectionRow, estilosLocales.primero]}>
                <Text style={styles.createSectionLabel}>Fotos</Text>
                <Text style={styles.createPhotoCount}>
                  {draft.photos.length}/{MAX_FOTOS}
                </Text>
              </View>

              <FotosPublicacion
                fotos={draft.photos}
                ocupado={isPicking}
                onElegir={(indice, origen) => void elegirFoto(indice, origen)}
                onQuitar={(indice) =>
                  updateDraft({
                    photos: draft.photos.filter((_, i) => i !== indice),
                  })
                }
              />

              <Text style={[styles.createFieldLabel, estilosLocales.etiqueta]}>
                Nombre
              </Text>
              <TextInput
                accessibilityLabel="Nombre de la publicación"
                value={draft.name}
                onChangeText={(name) => updateDraft({ name })}
                placeholder="Ej. Calculadora científica"
                placeholderTextColor={placeholderColor}
                maxLength={40}
                style={styles.input}
              />

              <Text style={[styles.createFieldLabel, estilosLocales.etiqueta]}>
                Descripción
              </Text>
              <TextInput
                accessibilityLabel="Descripción"
                value={draft.description}
                onChangeText={(description) => updateDraft({ description })}
                placeholder="Estado, uso y detalles"
                placeholderTextColor={placeholderColor}
                multiline
                style={[styles.input, styles.descriptionInput]}
              />

              <Text style={[styles.createFieldLabel, estilosLocales.etiqueta]}>
                Lugar de entrega (opcional)
              </Text>
              <TextInput
                accessibilityLabel="Lugar de entrega, opcional"
                value={draft.ubicacion}
                onChangeText={(ubicacion) => updateDraft({ ubicacion })}
                placeholder="Ej. Edificio B"
                placeholderTextColor={placeholderColor}
                maxLength={LARGO_UBICACION}
                style={styles.input}
              />

              {/* Con productos, cada uno lleva su precio y cuántos hay: la fila sobra */}
              {conOpciones ? null : (
                <View
                  style={[styles.createBottomRow, estilosLocales.filaAbajo]}
                >
                  {categoryPriceMode(draft.category) !== "none" ? (
                    <View style={styles.createPriceColumn}>
                      <Text
                        style={[
                          styles.createFieldLabel,
                          estilosLocales.etiqueta,
                        ]}
                      >
                        Precio
                      </Text>
                      <TextInput
                        accessibilityLabel="Precio"
                        value={draft.priceText}
                        onChangeText={(priceText) => updateDraft({ priceText })}
                        placeholder="$0.00"
                        placeholderTextColor={placeholderColor}
                        keyboardType="decimal-pad"
                        style={[styles.input, styles.createPriceInput]}
                      />
                    </View>
                  ) : null}
                  <View style={styles.createPriceColumn}>
                    <Text
                      style={[styles.createFieldLabel, estilosLocales.etiqueta]}
                    >
                      Cantidad
                    </Text>
                    <TextInput
                      accessibilityLabel="Cantidad disponible"
                      value={draft.quantityText}
                      onChangeText={(quantityText) =>
                        updateDraft({
                          quantityText: quantityText.replace(/[^0-9]/g, ""),
                        })
                      }
                      placeholder="1"
                      placeholderTextColor={placeholderColor}
                      keyboardType="number-pad"
                      maxLength={4}
                      style={[styles.input, styles.createPriceInput]}
                    />
                  </View>
                </View>
              )}

              {/* Lo último del formulario: los productos, en un acordeón */}
              {conProductos ? (
                <View style={estilosLocales.productos}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: productosAbiertos }}
                    accessibilityLabel="Productos, opcional"
                    onPress={alternarProductos}
                    style={estilosLocales.encabezado}
                  >
                    <View style={estilosLocales.textos}>
                      <Text style={styles.createSectionLabel}>
                        Productos (opcional)
                      </Text>
                      <Text style={styles.createPhotoCount}>
                        {productosAbiertos
                          ? `${draft.options.length} de ${MAX_OPCIONES}`
                          : "Agrega sabores, tamaños…"}
                      </Text>
                    </View>
                    <Ionicons
                      name={productosAbiertos ? "chevron-up" : "chevron-down"}
                      size={20}
                      color={isDark ? "#A9A5B7" : "#586170"}
                    />
                  </Pressable>
                  {productosAbiertos ? (
                    <Animated.View
                      entering={FadeIn.duration(180)}
                      style={estilosLocales.contenido}
                    >
                      <Text style={styles.createPhotoHint}>
                        Sin productos, se pide la publicación completa.
                      </Text>
                      <ProductosPublicacion
                        opciones={draft.options}
                        ocupado={isPicking}
                        onCambiar={cambiarOpcion}
                        onElegirFoto={(key) => void elegirFotoOpcion(key)}
                        onQuitar={(key) =>
                          updateDraft({
                            options: draft.options.filter((o) => o.key !== key),
                          })
                        }
                        onAgregar={() =>
                          updateDraft({
                            options: [...draft.options, nuevaOpcion()],
                          })
                        }
                      />
                    </Animated.View>
                  ) : null}
                </View>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={publishing}
                onPress={handlePublish}
                style={({ pressed }) => [
                  styles.primaryButton,
                  estilosLocales.botonPublicar,
                  // Siempre 26 px sobre el botón, haya productos o no
                  { marginTop: conProductos ? 0 : 26 },
                  pressed && styles.pressed,
                  publishing && styles.disabledButton,
                ]}
              >
                <Text
                  style={[
                    styles.primaryButtonText,
                    estilosLocales.textoPublicar,
                  ]}
                >
                  {publishing ? "Publicando..." : "Publicar"}
                </Text>
              </Pressable>
            </>
          )}
        </Animated.ScrollView>
        <CabeceraLegal
          titulo={step === "category" ? "Crear publicación" : "Fotos y datos"}
          alto={altoCabecera}
          desplazado={desplazado}
          suave
          onLayout={(e) => setAltoCabecera(e.nativeEvent.layout.height)}
          onVolver={() =>
            step === "category" ? navigate("home") : cambiarPaso("category")
          }
        />
      </KeyboardAvoidingView>
    </FuenteTexto.Provider>
  );
}

const estilosLocales = StyleSheet.create({
  // Redondo del todo y con el mismo azul del botón "Siguiente" del pedido
  botonPublicar: { borderRadius: 999, backgroundColor: "#1673E8" },
  // Sin tanto bold, y un poco más grande
  textoPublicar: { fontSize: 15, fontWeight: "600" },
  // Lo primero del paso 2, más abajo del encabezado
  primero: { marginTop: 28 },
  // Más aire entre una sección y otra
  etiqueta: { marginTop: 24 },
  ayudaFotos: { marginTop: 14, marginBottom: 14 },
  filaAbajo: { marginBottom: 0 },
  // Productos: una sección más (sin caja), alineada con las de arriba y separada de Publicar
  productos: { marginTop: 34, marginBottom: 26 },
  encabezado: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
  },
  textos: { flex: 1, gap: 2 },
  contenido: { marginTop: 4 },
});
