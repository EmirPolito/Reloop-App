import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAvisos } from "@/features/avisos/AvisosProvider";
import { categoryPriceMode } from "@/features/marketplace/rules";
import type { CategoryId } from "@/features/marketplace/types";
import { useNavegacion } from "@/features/navigation/useNavegacion";
import { AppIcon } from "@/features/shared/AppIcon";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { CATEGORY_COVER_IMAGES } from "@/features/shared/constants";
import { FuenteTexto, Text, TextInput } from "@/features/shared/Text";
import { useImagePicker } from "@/hooks/useImagePicker";
import {
  EMPTY_DRAFT,
  FORM_CATEGORY_LABELS,
  LARGO_UBICACION,
  MAX_FOTOS,
  MAX_OPCIONES,
  nuevaOpcion,
  opcionVacia,
  usesOptions,
  type DraftOption,
  type ProductDraft,
} from "./draftRules";
import { FotosPublicacion, type OrigenFoto } from "./FotosPublicacion";
import { usePublishProduct } from "./hooks/usePublishProduct";
import { ProductosPublicacion } from "./ProductosPublicacion";

const CATEGORY_DESCRIPTIONS = {
  venta: "Emprende con tus productos",
  cambio: "Cámbialo por algo que necesites",
  donacion: "Regálalo a alguien de tu comunidad",
  mascota: "Encuentra un hogar",
  comida: "Ofrece y emprende tus alimentos",
  servicio: "Ofrece tus servicios de streaming",
} as const;

/** Anuncios aún no se pueden crear: la opción sale apagada y avisa que viene pronto */
const IMAGEN_ANUNCIOS = require("@/assets/images/home-banners/anuncio2.png");

const CREATE_CATEGORY_ROWS: readonly (readonly CategoryId[])[] = [
  ["mascota", "cambio"],
  ["donacion", "servicio"],
  ["comida", "venta"],
];

export function PantallaCrearPublicacion() {
  const { styles, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { navigate } = useNavegacion();
  const { mostrar } = useAvisos();
  const { isPicking, pickSquareImage, pickPostImages, takeSquarePhoto } =
    useImagePicker();
  const { publish, publishing } = usePublishProduct();
  const [draft, setDraft] = useState<ProductDraft>(EMPTY_DRAFT);
  const [step, setStep] = useState<"category" | "details">("category");
  // Productos: un acordeón cerrado al principio
  const [productosAbiertos, setProductosAbiertos] = useState(false);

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
      setStep("category");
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
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.createContent,
            // Sin barra de navegación en esta pantalla: abajo solo la zona segura y un margen
            { paddingBottom: insets.bottom + 24 },
          ]}
        >
          <View style={styles.createHeader}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={step === "category" ? "Cerrar" : "Volver"}
              onPress={() =>
                step === "category" ? navigate("home") : setStep("category")
              }
              style={styles.closeButton}
            >
              <AppIcon
                name={step === "category" ? "close" : "back"}
                size={19}
                color={isDark ? "#FFFFFF" : "#23242C"}
              />
            </Pressable>

            <View style={styles.createStepHeading}>
              {step === "category" ? (
                <Text style={styles.createStepSubtitle}>Paso 1 de 2</Text>
              ) : (
                <>
                  <Text style={styles.createTitle}>Fotos y datos</Text>
                  <Text style={styles.createStepSubtitle}>Paso 2 de 2</Text>
                </>
              )}
            </View>
            <View style={styles.closeButtonSpacer} />
          </View>

          {step === "category" ? (
            <>
              <Text style={styles.createStepTitle}>¿Qué quieres publicar?</Text>
              <Text style={styles.createStepDescription}>
                Elige el tipo; luego agregas fotos y datos.
              </Text>

              <View style={estilosLocales.categorias}>
                {CREATE_CATEGORY_ROWS.map((row) => (
                  <View
                    key={row.join("-")}
                    style={estilosLocales.filaCategorias}
                  >
                    {row.map((id) => (
                      <Pressable
                        key={id}
                        accessibilityRole="button"
                        accessibilityLabel={`${FORM_CATEGORY_LABELS[id]}. ${CATEGORY_DESCRIPTIONS[id]}`}
                        onPress={() => {
                          updateDraft({ category: id });
                          setStep("details");
                        }}
                        style={({ pressed }) => [
                          estilosLocales.tarjetaCategoria,
                          pressed && estilosLocales.tarjetaCategoriaPresionada,
                        ]}
                      >
                        <Image
                          source={CATEGORY_COVER_IMAGES[id]}
                          contentFit="cover"
                          style={estilosLocales.imagenCategoria}
                        />
                        <Text
                          numberOfLines={1}
                          style={[
                            estilosLocales.descripcionCategoria,
                            { color: isDark ? "#C6C4CD" : "#747780" },
                          ]}
                        >
                          {CATEGORY_DESCRIPTIONS[id]}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                ))}
                <View style={estilosLocales.filaCategorias}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Anuncios. Próximamente"
                    accessibilityState={{ disabled: true }}
                    onPress={() =>
                      mostrar({
                        tipo: "proximamente",
                        titulo: "Próximamente",
                        descripcion: "Muy pronto podrás crear anuncios.",
                      })
                    }
                    style={[
                      estilosLocales.tarjetaCategoria,
                      estilosLocales.tarjetaApagada,
                    ]}
                  >
                    <Image
                      source={IMAGEN_ANUNCIOS}
                      contentFit="cover"
                      style={estilosLocales.imagenCategoria}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        estilosLocales.descripcionCategoria,
                        { color: isDark ? "#C6C4CD" : "#747780" },
                      ]}
                    >
                      Anuncios · Próximamente
                    </Text>
                  </Pressable>
                  {/* Mitad vacía: la tarjeta queda del mismo ancho que las demás */}
                  <View style={estilosLocales.tarjetaCategoria} />
                </View>
              </View>
            </>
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

              <View style={[styles.createBottomRow, estilosLocales.filaAbajo]}>
                {/* Con productos, cada uno lleva su precio */}
                {categoryPriceMode(draft.category) !== "none" &&
                !conOpciones ? (
                  <View style={styles.createPriceColumn}>
                    <Text
                      style={[styles.createFieldLabel, estilosLocales.etiqueta]}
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
                {/* Con productos, cada uno lleva cuántos hay */}
                {conOpciones ? null : (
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
                )}
                <View style={styles.createCommunityColumn}>
                  <Text
                    style={[styles.createFieldLabel, estilosLocales.etiqueta]}
                  >
                    Comunidad
                  </Text>
                  <View style={styles.createCommunity}>
                    <Text style={styles.createCommunityText}>UTSV</Text>
                  </View>
                </View>
              </View>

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
        </ScrollView>
      </KeyboardAvoidingView>
    </FuenteTexto.Provider>
  );
}

const estilosLocales = StyleSheet.create({
  categorias: { gap: 30 },
  filaCategorias: { flexDirection: "row", gap: 12 },
  tarjetaCategoria: { flex: 1, minWidth: 0, alignItems: "stretch" },
  tarjetaCategoriaPresionada: { opacity: 0.82 },
  // Desactivada: opaca, como algo que todavía no se puede usar
  tarjetaApagada: { opacity: 0.4 },
  imagenCategoria: {
    width: "100%",
    aspectRatio: 321 / 199,
    borderRadius: 18,
  },
  descripcionCategoria: {
    fontSize: 10,
    lineHeight: 13,
    textAlign: "center",
    marginTop: 7,
  },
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
