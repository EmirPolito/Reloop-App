import { useRouter } from "expo-router";
import { useMemo } from "react";

import type { DocumentoLegalId } from "@/features/legal/logica/textosLegales";
import { TAB_HREFS, type Tab } from "../logica/rutas";

/**
 * Navegación de la app con nombres de negocio. Las pantallas no conocen las rutas:
 * si una ruta cambia, solo se edita aquí.
 */
export function useNavegacion() {
  const router = useRouter();

  return useMemo(
    () => ({
      /** Cambia de pestaña. */
      navigate: (tab: Tab) => router.navigate(TAB_HREFS[tab]),
      openProduct: (productId: string) =>
        router.push({ pathname: "/product/[id]", params: { id: productId } }),
      openUserProfile: (userId: string) =>
        router.push({ pathname: "/user/[id]", params: { id: userId } }),
      /** Seguidores y seguidos de una persona, en una sola lista */
      openFollows: (userId: string) =>
        router.push({ pathname: "/seguidores/[id]", params: { id: userId } }),
      openEditProfile: () => router.push("/editar-perfil"),
      openNotifications: () => router.push("/notificaciones"),
      /** Mapa del campus (solo miembros UTSV) */
      openMap: () => router.push("/mapa"),
      /** Módulo de búsqueda (se abre encima del inicio) */
      openSearch: () => router.push("/buscar"),
      /** Política de privacidad o términos, en su propia pantalla */
      openLegal: (documento: DocumentoLegalId) =>
        router.push({ pathname: "/legal/[documento]", params: { documento } }),
      /** Planes de ReLoop Premium y anuncios */
      openPremium: () => router.push("/premium"),
      /** Buscador de chats, en su propia pantalla */
      openChatSearch: () => router.push("/buscar-chats"),
      /** Las tarjetas para recibir transferencias: verlas y crear una nueva */
      openCards: () => router.push("/tarjetas"),
      /** Crear un anuncio (solo Premium) */
      openCreateAd: () => router.push("/crear-anuncio"),
      openThread: (chatId: string) =>
        router.push({ pathname: "/chat/[id]", params: { id: chatId } }),
      /** Vuelve a la pantalla anterior; si no hay (enlace directo), al inicio. */
      back: () => (router.canGoBack() ? router.back() : router.replace("/")),
    }),
    [router],
  );
}
