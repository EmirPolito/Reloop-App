import * as DocumentPicker from "expo-document-picker";
import { Skeleton } from "heroui-native";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  Keyboard,
  Platform,
  ScrollView,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  FadeIn,
  useAnimatedKeyboard,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { conSalida } from "@/components/salidaModulo";
import { useAvisos } from "@/features/avisos/logica/ProveedorAvisos";
import { BackHeader } from "@/components/ui/CabeceraRegreso";
import { DeslizarConBoton } from "@/components/ui/DeslizarConBoton";
import { EmptyState } from "@/components/ui/EstadoVacio";
import { ConfirmarEliminar } from "@/features/marketplace/components/ConfirmarEliminar";
import { useProduct } from "@/features/marketplace/hooks/usePublicacionesPorId";
import { deleteProduct } from "@/features/marketplace/logica/repositorioPublicaciones";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { useDraft } from "@/features/crear-publicacion/logica/ProveedorBorradores";
import { allowsProductRating } from "@/features/marketplace/logica/reglasPublicacion";
import { BotonPedirCalificacion } from "@/features/resenas/components/BotonPedirCalificacion";
import type { EstadoPedido, Pedido } from "@/features/pedidos/logica/formatoPedido";
import { OlaCalificacion } from "@/features/resenas/components/OlaCalificacion";
import { useEstadoResena } from "@/features/resenas/logica/repositorioResenas";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { SelectorTarjetas } from "@/features/tarjetas/5-selector-tarjetas";
import type { Tarjeta } from "@/features/tarjetas/logica/formatoTarjeta";
import { useTarjetas } from "@/features/tarjetas/logica/repositorioTarjetas";
import { useImagePicker } from "@/hooks/useSelectorImagen";
import { useLatestRef } from "@/hooks/useUltimoValor";
import { showErrorAlert } from "@/utils/alertas";
import { useChatActions, useChats } from "./logica/ProveedorChats";
import { VisorImagenes } from "./components/VisorImagenes";
import { BurbujaMensaje } from "./components/BurbujaMensaje";
import { HUECO_SOBRE_TECLADO, CajaMensaje } from "./components/CajaMensaje";
import { CabeceraConversacion } from "./components/CabeceraConversacion";
import { SheetCamara } from "./components/SheetCamara";
import { useMensajesConversacion } from "./hooks/useMensajesConversacion";
import {
  THREAD_CONTENT_GAP,
  useThreadHeaderHeight,
} from "./logica/medidasConversacion";

const NO_IMAGES: string[] = [];
/** Lo que ocupa el botón de pedir calificación sobre el input (alto 48 + 10 de aire) */
const ALTO_BOTON_CALIFICACION = 58;

/**
 * Mientras llega el chat: burbujas de carga (el `Skeleton` de HeroUI), unas de la otra persona
 * a la izquierda y otras tuyas a la derecha
 */
function EsqueletoConversacion() {
  const burbujas: { mia: boolean; ancho: `${number}%` }[] = [
    { mia: false, ancho: "60%" },
    { mia: false, ancho: "40%" },
    { mia: true, ancho: "55%" },
    { mia: false, ancho: "70%" },
    { mia: true, ancho: "35%" },
  ];
  return (
    <View
      accessibilityLabel="Cargando la conversación"
      accessibilityRole="progressbar"
      style={{ paddingHorizontal: 17, paddingTop: 24, gap: 10 }}
    >
      {burbujas.map(({ mia, ancho }, i) => (
        <Skeleton
          key={i}
          className="h-10 rounded-3xl"
          style={{ width: ancho, alignSelf: mia ? "flex-end" : "flex-start" }}
        />
      ))}
    </View>
  );
}

export function PantallaConversacion({ chatId }: { chatId: string }) {
  const insets = useSafeAreaInsets();
  const headerHeight = useThreadHeaderHeight();
  const { styles, isDark } = useAppTheme();
  const { chats, status: chatsStatus } = useChats();
  const {
    sendMessage,
    sendCard,
    requestReview,
    respondOrder,
    markRead,
    deleteMessage,
  } = useChatActions();
  const { uid } = useSessionUser();
  const { mostrar } = useAvisos();
  const tarjetas = useTarjetas();
  const activeChat = chats.find((chat) => chat.id === chatId) ?? null;
  const { messages, status: messagesStatus } = useMensajesConversacion(
    chatId,
    activeChat?.deletedAt,
  );
  // Solo se animan los mensajes enviados después de abrir el chat. Antes se contaban los que
  // había en la primera tanda: Firestore entrega primero los del teléfono y luego los del
  // servidor, y los de esa segunda tanda entraban animados como si fueran nuevos
  const [abiertoEn] = useState(() => Date.now());
  const [productoAgotadoId, setProductoAgotadoId] = useState<string | null>(
    null,
  );
  const [eliminandoAgotada, setEliminandoAgotada] = useState(false);
  // La lista se muestra cuando ya quedó en el último mensaje: si no, se veía arriba y brincaba
  const [enPosicion, setEnPosicion] = useState(false);
  // Se muestra en cuanto cargan los mensajes, dos cuadros después (ya acomodada y en el último).
  // No basta con esperar a que cambie el tamaño del contenido: en una conversación corta el
  // contenedor mide siempre lo mismo que la pantalla y en iPhone ese aviso no volvía a llegar,
  // así que la lista se quedaba invisible
  useEffect(() => {
    if (enPosicion || messagesStatus === "loading") return;
    let segundo = 0;
    const primero = requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: false });
      segundo = requestAnimationFrame(() => setEnPosicion(true));
    });
    return () => {
      cancelAnimationFrame(primero);
      cancelAnimationFrame(segundo);
    };
  }, [enPosicion, messagesStatus]);
  const { back, openUserProfile, openCards } = useNavegacion();
  const { pickImages } = useImagePicker();
  const [messageDraft, setMessageDraft] = useDraft(`message:${chatId}`);
  // Sale con la animación de módulo y luego regresa
  const volver = useCallback(() => conSalida(back), [back]);

  const [showCards, setShowCards] = useState(false);
  const [showCamara, setShowCamara] = useState(false);
  const [selectedImages, setSelectedImages] = useState<string[]>(NO_IMAGES);
  const [sending, setSending] = useState(false);
  const [viewer, setViewer] = useState({ images: NO_IMAGES, initialIndex: 0 });
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  // Con el teclado la lista sube con una transformación (que corre en el hilo de UI y no
  // obliga a recalcular el tamaño de todos los mensajes en cada cuadro, como hacía el margen).
  // Solo sube lo que hace falta: una conversación corta no se mueve ni se esconde.
  const keyboard = useAnimatedKeyboard();
  const alturaLista = useSharedValue(0);
  const alturaContenido = useSharedValue(0);
  // La lista sube lo mismo que el input (lo que el teclado rebasa la zona segura de abajo, más
  // su hueco), no el alto completo del teclado: si no, el último mensaje subía de más
  const bottomInset = insets.bottom;

  // Con el teclado abierto la lista sube, pero no se encoge: lo de arriba queda debajo del
  // encabezado y la lista creía que ya lo mostraba todo, así que no se podía desplazar para
  // verlo (se pegaba y regresaba). Mientras el teclado está abierto se agrega ese mismo tramo
  // al scroll, arriba, para poder llegar a los primeros mensajes
  const [tecladoFinal, setTecladoFinal] = useState(0);
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const abre = Keyboard.addListener(
      ios ? "keyboardWillShow" : "keyboardDidShow",
      (e) => setTecladoFinal(e.endCoordinates.height),
    );
    const cierra = Keyboard.addListener(
      ios ? "keyboardWillHide" : "keyboardDidHide",
      () => setTecladoFinal(0),
    );
    return () => {
      abre.remove();
      cierra.remove();
    };
  }, []);
  const extraArriba =
    tecladoFinal > 0
      ? Math.max(tecladoFinal - bottomInset, 0) + HUECO_SOBRE_TECLADO
      : 0;
  const listStyle = useAnimatedStyle(() => {
    const teclado = keyboard.height.get();
    const levantar =
      Math.max(teclado - bottomInset, 0) +
      Math.min(teclado / 40, 1) * HUECO_SOBRE_TECLADO;
    const visible = alturaLista.get();
    const ocupado = Math.min(alturaContenido.get(), visible);
    const subir = Math.min(
      levantar,
      Math.max(0, ocupado - (visible - levantar)),
    );
    return { transform: [{ translateY: -subir }] };
  });

  const { product: relatedProduct } = useProduct(
    productoAgotadoId ?? activeChat?.productId,
  );
  const eliminarAgotada = useCallback(async () => {
    if (
      !productoAgotadoId ||
      relatedProduct?.id !== productoAgotadoId ||
      eliminandoAgotada
    ) {
      return;
    }
    const producto = relatedProduct;
    setEliminandoAgotada(true);
    try {
      await deleteProduct(producto.id);
      setProductoAgotadoId(null);
      mostrar({
        tipo: "eliminada",
        titulo: "Publicación eliminada",
        descripcion: `"${producto.name}" se eliminó correctamente.`,
      });
    } catch (error) {
      setProductoAgotadoId(null);
      showErrorAlert("No se pudo eliminar la publicación", error);
    } finally {
      setEliminandoAgotada(false);
    }
  }, [productoAgotadoId, relatedProduct, eliminandoAgotada, mostrar]);
  // Al vendedor de venta o comida: el botón para pedir que lo califiquen, sobre el input. Solo
  // sale si en este chat aceptó un pedido de esa publicación (uno rechazado no cuenta) y se va
  // en cuanto la otra persona ya lo calificó
  const ventaAceptada =
    relatedProduct?.isMine === true &&
    allowsProductRating(relatedProduct.category) &&
    messages.some(
      (message) =>
        message.pedido?.productoId === relatedProduct.id &&
        message.pedido.estado === "aceptado",
    );
  const estadoVendedor = useEstadoResena(
    ventaAceptada ? relatedProduct?.id : undefined,
    activeChat?.otherId,
    { conSolicitud: true },
  );
  const pideCalificacion =
    ventaAceptada &&
    estadoVendedor !== undefined &&
    estadoVendedor.resena === null;
  const unread = activeChat?.unread ?? false;
  // Si me pidieron calificar esta publicación: mientras no sepa si ya la califiqué, o si ya lo
  // hice, la solicitud no sale en el chat (la reseña se ve en la publicación)
  const miResena = useEstadoResena(
    relatedProduct && !relatedProduct.isMine ? relatedProduct.id : undefined,
    uid,
    { conSolicitud: false },
  );
  // Al enviarla, una ola cubre la pantalla desde su botón; mientras dura, la solicitud sigue
  // (debajo) y se va cuando la ola termina
  const [olaCalificacion, setOlaCalificacion] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const solicitudPendiente =
    olaCalificacion !== null ||
    (miResena !== undefined && miResena.resena === null);
  // La solicitud de calificación solo la ve quien la recibe, y solo mientras no ha calificado.
  // Quien la pide no ve su mensaje: al pedirla le sale un aviso
  const visibles = messages.filter(
    (message) =>
      !message.calificacion || (message.from === "them" && solicitudPendiente),
  );

  // Abrir el chat (o recibir un mensaje con el chat abierto) lo marca como leído
  useEffect(() => {
    if (!unread) return;
    markRead(chatId).catch((error) =>
      console.warn("No se pudo marcar el chat como leído.", error),
    );
  }, [unread, chatId, markRead]);

  async function handleSend() {
    const text = messageDraft.trim();
    if ((!text && selectedImages.length === 0) || sending) return;
    const images = selectedImages;
    // Un texto se ve al instante (Firestore lo muestra antes de confirmarlo); las fotos hay que subirlas antes
    const uploading = images.length > 0;
    if (!uploading) setMessageDraft("");
    setSending(uploading);
    try {
      await sendMessage(chatId, { text, images });
      if (uploading) {
        setMessageDraft("");
        setSelectedImages(NO_IMAGES);
      }
    } catch (error) {
      if (!uploading) setMessageDraft(text);
      showErrorAlert("No se pudo enviar el mensaje", error);
    }
    // Sin `finally` (el error ya se atrapa arriba): con él, React Compiler no optimizaba la
    // pantalla de la conversación
    setSending(false);
  }

  // Handler estable para el botón de enviar (siempre llama a la última versión)
  const handleSendRef = useLatestRef(handleSend);
  const onSendPress = useCallback(() => {
    void handleSendRef.current();
  }, [handleSendRef]);

  const openImageViewer = useCallback(
    (images: string[], initialIndex: number) =>
      setViewer({ images, initialIndex }),
    [],
  );
  const closeImageViewer = useCallback(
    () => setViewer({ images: NO_IMAGES, initialIndex: 0 }),
    [],
  );
  // El vendedor acepta o rechaza un pedido (estable: las burbujas no se vuelven a dibujar)
  const responderPedido = useCallback(
    async (messageId: string, pedido: Pedido, estado: EstadoPedido) => {
      try {
        const agotado = await respondOrder(chatId, messageId, pedido, estado);
        if (agotado) setProductoAgotadoId(pedido.productoId);
      } catch (error) {
        showErrorAlert("No se pudo responder el pedido", error);
      }
    },
    [respondOrder, chatId],
  );

  function enviarTarjeta(tarjeta: Tarjeta) {
    setShowCards(false);
    sendCard(chatId, tarjeta).catch((error) =>
      showErrorAlert("No se pudo mandar la tarjeta", error),
    );
  }

  const agregarImagenes = (uris: string[]) => {
    if (uris.length > 0) setSelectedImages((current) => [...current, ...uris]);
  };

  /** "Enviar" en la cámara: manda la foto sola, sin tocar el texto ni las fotos ya elegidas */
  async function enviarFoto(uri: string) {
    setSending(true);
    try {
      await sendMessage(chatId, { text: "", images: [uri] });
    } catch (error) {
      showErrorAlert("No se pudo enviar la foto", error);
    }
    setSending(false);
  }

  async function handlePickImages() {
    agregarImagenes(await pickImages());
  }

  // Archivos: fotos guardadas en Archivos (iPhone) o en las carpetas del teléfono; el chat solo
  // manda imágenes, así que solo deja elegir esas
  async function handlePickFiles() {
    try {
      const resultado = await DocumentPicker.getDocumentAsync({
        type: "image/*",
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (!resultado.canceled)
        agregarImagenes(resultado.assets.map((archivo) => archivo.uri));
    } catch (error) {
      showErrorAlert("No se pudieron abrir tus archivos", error);
    }
  }

  const removeSelectedImage = (indexToRemove: number) =>
    setSelectedImages((current) =>
      current.filter((_, index) => index !== indexToRemove),
    );

  if (!activeChat) {
    // Un chat recién creado tarda un instante en llegar: solo es "no encontrado" si algo falló
    const notFound = chatsStatus === "error" || messagesStatus === "error";
    return (
      <View style={styles.fill}>
        <BackHeader title="Chat" onBack={volver} />
        {notFound ? (
          <Animated.View entering={FadeIn.duration(250)}>
            <EmptyState
              title="No encontramos la conversación"
              message="Vuelve a tus chats."
              icon="chat"
            />
          </Animated.View>
        ) : (
          <EsqueletoConversacion />
        )}
      </View>
    );
  }

  const fixedTop = headerHeight;

  return (
    <View style={styles.fill}>
      {/* 1. Los mensajes van PRIMERO y sin marginTop:
          ocupan toda la pantalla y pasan por detrás del header */}
      <Animated.ScrollView
        ref={scrollRef}
        style={[{ flex: 1, opacity: enPosicion ? 1 : 0 }, listStyle]}
        contentContainerStyle={[
          styles.threadMessages,
          {
            // En Android no hay contentInset: el tramo extra va como relleno
            paddingTop:
              fixedTop +
              THREAD_CONTENT_GAP +
              (Platform.OS === "ios" ? 0 : extraArriba),
            paddingHorizontal: 17,
            paddingBottom:
              Math.max(insets.bottom, 16) +
              (selectedImages.length > 0 ? 140 : 50) +
              (pideCalificacion ? ALTO_BOTON_CALIFICACION : 0) +
              // Aire entre el último mensaje y el input
              22,
          },
        ]}
        scrollIndicatorInsets={{ top: fixedTop }}
        // En iOS el tramo extra se agrega sin mover los mensajes (no cambia el contenido)
        contentInset={Platform.OS === "ios" ? { top: extraArriba } : undefined}
        keyboardShouldPersistTaps="handled"
        // En iPhone, tocar la barra de estado (o el borde de arriba de la billetera, que queda
        // pegado a ella) llevaba la conversación hasta el primer mensaje
        scrollsToTop={false}
        showsVerticalScrollIndicator={false}
        onLayout={(e: LayoutChangeEvent) =>
          alturaLista.set(e.nativeEvent.layout.height)
        }
        onContentSizeChange={(_, alto) => {
          alturaContenido.set(alto);
          scrollRef.current?.scrollToEnd({ animated: false });
        }}
      >
        {/* Mis burbujas se deslizan a la izquierda para eliminarlas (solo para mí); las de la
            otra persona no se eliminan */}
        {visibles.map((message, index) => (
          <DeslizarConBoton
            key={message.id}
            disabled={message.from !== "me"}
            forma="burbuja"
            alineacion={message.from === "me" ? "flex-end" : "flex-start"}
            onDelete={async () => {
              try {
                await deleteMessage(chatId, message.id);
              } catch (error) {
                showErrorAlert("No se pudo eliminar el mensaje", error);
                throw error;
              }
            }}
          >
            <BurbujaMensaje
              message={message}
              contactId={activeChat.otherId}
              contactName={activeChat.name}
              // El avatar sale en el primer mensaje de cada racha de la otra persona
              showAvatar={
                message.from === "them" && visibles[index - 1]?.from !== "them"
              }
              isNew={message.time >= abiertoEn}
              onOpenImages={openImageViewer}
              onEnviarCalificacion={setOlaCalificacion}
              onResponderPedido={responderPedido}
            />
          </DeslizarConBoton>
        ))}
      </Animated.ScrollView>

      {/* 2. El header va DESPUÉS de la lista, así queda por encima */}
      <CabeceraConversacion
        contactId={activeChat.otherId}
        contactName={activeChat.name}
        onBack={volver}
        onOpenProfile={() => openUserProfile(activeChat.otherId)}
        onOpenWallet={() => setShowCards(true)}
      />

      <SelectorTarjetas
        visible={showCards}
        tarjetas={tarjetas}
        onElegir={enviarTarjeta}
        onNueva={() => {
          setShowCards(false);
          openCards();
        }}
        onClose={() => setShowCards(false)}
      />

      <ConfirmarEliminar
        producto={
          productoAgotadoId && relatedProduct?.id === productoAgotadoId
            ? relatedProduct
            : null
        }
        eliminando={eliminandoAgotada}
        titulo="Producto inexistente"
        mensaje="Ya no hay unidades disponibles. ¿Deseas eliminar la publicación?"
        onCancelar={() => setProductoAgotadoId(null)}
        onConfirmar={() => void eliminarAgotada()}
      />

      <SheetCamara
        visible={showCamara}
        isDark={isDark}
        onClose={() => setShowCamara(false)}
        onEnviar={(uri) => {
          setShowCamara(false);
          void enviarFoto(uri);
        }}
      />

      <VisorImagenes
        images={viewer.images}
        initialIndex={viewer.initialIndex}
        onClose={closeImageViewer}
      />

      <CajaMensaje
        draft={messageDraft}
        onChangeDraft={setMessageDraft}
        onSubmit={onSendPress}
        onSendPress={onSendPress}
        sending={sending}
        images={selectedImages}
        onCamara={() => setShowCamara(true)}
        onGaleria={() => void handlePickImages()}
        onArchivos={() => void handlePickFiles()}
        onRemoveImage={removeSelectedImage}
        onOpenImage={openImageViewer}
        encima={
          pideCalificacion && relatedProduct ? (
            <BotonPedirCalificacion
              solicitada={estadoVendedor?.solicitada ?? false}
              onPedir={() =>
                requestReview(chatId, relatedProduct)
                  .then(() =>
                    mostrar({
                      tipo: "exito",
                      titulo: "Calificación pedida",
                      descripcion: "Le avisamos para que te califique.",
                    }),
                  )
                  .catch((error) =>
                    showErrorAlert("No se pudo pedir la calificación", error),
                  )
              }
            />
          ) : null
        }
      />

      {olaCalificacion ? (
        <OlaCalificacion
          origen={olaCalificacion}
          onFin={() => setOlaCalificacion(null)}
        />
      ) : null}
    </View>
  );
}
