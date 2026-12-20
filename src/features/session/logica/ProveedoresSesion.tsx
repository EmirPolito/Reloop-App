import type { PropsWithChildren } from "react";

import type { SessionUser } from "@/features/auth/logica/ProveedorAuth";
import { AvisosProvider } from "@/features/avisos/logica/ProveedorAvisos";
import { ChatProvider } from "@/features/chats/logica/ProveedorChats";
import { MapaProvider } from "@/features/mapa/logica/ProveedorMapa";
import { MarketplaceProvider } from "@/features/marketplace/logica/ProveedorPublicaciones";
import { NotificationsProvider } from "@/features/notificaciones/logica/ProveedorNotificaciones";
import { ProfileProvider } from "@/features/perfil/logica/ProveedorPerfil";
import { DraftsProvider } from "@/features/crear-publicacion/logica/ProveedorBorradores";
import { SessionUserProvider } from "./ProveedorUsuarioSesion";

/**
 * Estado de una sesión iniciada. El layout `(app)` lo monta con el uid como `key`:
 * al cerrar sesión se descarta entero (y con él todas las suscripciones a Firestore),
 * así una cuenta nunca ve datos de otra. Todos los proveedores leen de Firestore con
 * el uid de `SessionUserProvider`, así que su orden entre sí no importa.
 */
export function SessionProviders({
  user,
  children,
}: PropsWithChildren<{ user: SessionUser }>) {
  return (
    <SessionUserProvider user={user}>
      <ProfileProvider>
        <MarketplaceProvider>
          <ChatProvider>
            <NotificationsProvider>
              <DraftsProvider>
                <MapaProvider>
                  <AvisosProvider>{children}</AvisosProvider>
                </MapaProvider>
              </DraftsProvider>
            </NotificationsProvider>
          </ChatProvider>
        </MarketplaceProvider>
      </ProfileProvider>
    </SessionUserProvider>
  );
}
