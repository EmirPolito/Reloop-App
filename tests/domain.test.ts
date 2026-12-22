// Pruebas de la lógica pura de la app (sin Firebase ni React Native): filtros, reglas de categorías,
// borrador de publicación, filas del inicio, búsqueda de chats y mapeo de documentos de Firestore.
// Se ejecutan con: npm run test:domain
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import type { DocumentData, DocumentSnapshot } from "firebase/firestore";
import { Timestamp } from "firebase/firestore";

import { chatIdFor, introMessageFor, mapChat, mapMessage } from "@/features/chats/logica/mapeoChats";
import { filterChats } from "@/features/chats/logica/filtrosChats";
import {
  claveEnTarjeta,
  faltanteTarjeta,
  formatearBeneficiario,
  formatearClave,
  formatearInstitucion,
  nombrePropio,
  textoParaCopiar,
} from "@/features/tarjetas/logica/formatoTarjeta";
import { buildNewProduct, validateDraft, EMPTY_DRAFT } from "@/features/crear-publicacion/logica/reglasBorrador";
import { buildHomeFeedRows, homeRowKey } from "@/features/home/logica/filasInicio";
import { anuncioVigente, anunciosRestantes, normalizarLink, proximoVencimientoAnuncio, renovacionAnuncios, validarAnuncio, VIDA_ANUNCIO_MS } from "@/features/anuncios/logica/reglasAnuncio";
import { destacadas, filterProducts, filtersReducer, NO_FILTERS } from "@/features/marketplace/logica/filtrosInicio";
import { modoDeBusqueda } from "@/features/busqueda/logica/modoBusqueda";
import { estadoBarraParaRuta } from "@/features/navigation/logica/rutas";
import { pasoDesdeIndice, PASOS_ONBOARDING, puedeFinalizar } from "@/features/onboarding/logica/reglasOnboarding";
import { isMembershipActive, mapMembership, tiempoRestante } from "@/features/premium/logica/reglasMembresia";
import {
  normalizarNombre,
  normalizarUsername,
  PATRON_USERNAME,
  sugerirUsername,
  validarUsername,
} from "@/features/perfil/logica/nombreUsuario";
import { mapProduct, mapReview } from "@/features/marketplace/logica/mapeoPublicaciones";
import { cambiarInventarioPorPedido } from "@/features/marketplace/logica/inventario";
import {
  faltantePedido,
  formatearDinero,
  leerPedido,
  textoPedido,
  textoRespuestaPedido,
  totalDe,
} from "@/features/pedidos/logica/formatoPedido";
import { etiquetaEstrellas, faltanteResena, leerSolicitud } from "@/features/resenas/logica/formatoResena";
import {
  allowsProductRating,
  averageRatingLabel,
  categoryPriceMode,
  formatProductPrice,
  formatPublicationTime,
  productBadgeLabel,
} from "@/features/marketplace/logica/reglasPublicacion";
import type { Chat, Product } from "@/features/marketplace/logica/tipos";
import {
  defaultProfile,
  isCurrentProfileDocument,
  mapProfile,
  toProfileDocument,
} from "@/features/perfil/logica/mapeoPerfil";
import {
  ESTILO_BOTON_ACCION,
  gradienteHeader,
  TEMAS,
} from "@/features/perfil/logica/temasPerfil";
import { isOrb, ORBES } from "@/constants/orbes";
import { mapNotification, notificacionDesdePush, toNotificationDocument } from "@/features/notificaciones/logica/mapeoNotificaciones";
import {
  formatNotificationTime,
  groupNotifications,
  notificationIdFor,
  notificationMessage,
  notificationTarget,
  unreadBadgeLabel,
  claveAnuncio,
  llegadasNuevas,
} from "@/features/notificaciones/logica/reglasNotificaciones";
import type { AppNotification } from "@/features/notificaciones/logica/tipos";
import { CAMPUS_CENTRO, CAMPUS_POLIGONO, estaEnCajaDelCampus, estaEnCampus } from "@/features/mapa/logica/campus";
import { distanciaMetros, estaDentroDePoligono, formatearDistancia, formatearDuracion, largoLineaMetros } from "@/features/mapa/logica/geometria";
import { aCoordenada, aCuadricula } from "@/features/mapa/logica/geoCampus";
import { rutaCampus } from "@/features/mapa/logica/rutaCampus";
import { ajustarRuta, calcularRuta, rutaDesdeRespuesta, rutaRecta } from "@/features/mapa/logica/ruta";
import { elegirMostrar, nombrePedido, ocultosSegun, productosEnMapa, seEntregaEnCampus,
  CRITERIO_ENCUENTRO, CRITERIO_VISIBLE, debePublicar, encuentrosVigentes, mapConfigMapa, mapEncuentro, mapUbicacion,
  otraPersona, tocarEntrega, transicionPermitida, ubicacionVigente,
} from "@/features/mapa/logica/reglasMapa";
import type { Encuentro } from "@/features/mapa/logica/tiposMapa";
import { isRemoteImage, optimizedImageUrl } from "@/lib/urlImagen";
import { parsePrice } from "@/utils/precio";
import { getInitials } from "@/utils/texto";
import { isValidEmail, validarPorCampo } from "@/utils/validaciones";

function snap(id: string, data: DocumentData | undefined) {
  return { id, data: () => data } as unknown as DocumentSnapshot<DocumentData>;
}
const ts = (millis: number) => Timestamp.fromMillis(millis);

function product(over: Partial<Product> = {}): Product {
  return {
    id: "p1", ownerId: "u1", name: "Calculadora", description: "Casi nueva", category: "venta",
    price: 280, imageUri: null, images: [], options: [], seller: "Ana", rating: 4.5, reviewCount: 2, availableQuantity: 1,
    distance: "0.0 km", isMine: false, createdAt: 1, ...over,
  };
}

describe("lo más destacado de la búsqueda", () => {
  it("mejor calificadas primero; empate por más reseñas y luego las más recientes", () => {
    const lista = [
      product({ id: "sin", rating: undefined, reviewCount: 0, createdAt: 9 }),
      product({ id: "cuatro", rating: 4, reviewCount: 3, createdAt: 1 }),
      product({ id: "cinco-pocas", rating: 5, reviewCount: 1, createdAt: 1 }),
      product({ id: "cinco-muchas", rating: 5, reviewCount: 8, createdAt: 1 }),
      product({ id: "cuatro-nueva", rating: 4, reviewCount: 3, createdAt: 5 }),
    ];
    assert.deepEqual(destacadas(lista, 4).map((p) => p.id), ["cinco-muchas", "cinco-pocas", "cuatro-nueva", "cuatro"]);
  });
});

describe("filtros del inicio", () => {
  it("escribir cambia la búsqueda y no toca la categoría", () => {
    const next = filtersReducer({ query: "", category: "venta" }, { type: "queryChanged", query: "cal" });
    assert.deepEqual(next, { query: "cal", category: "venta" });
  });
  it("tocar la misma categoría la quita; otra la cambia", () => {
    const on = filtersReducer(NO_FILTERS, { type: "categoryToggled", category: "comida" });
    assert.equal(on.category, "comida");
    assert.equal(filtersReducer(on, { type: "categoryToggled", category: "comida" }).category, null);
    assert.equal(filtersReducer(on, { type: "categoryToggled", category: "venta" }).category, "venta");
  });
  it("limpiar sin nada activo devuelve el mismo objeto (no re-renderiza)", () => {
    assert.equal(filtersReducer(NO_FILTERS, { type: "filtersCleared" }), NO_FILTERS);
    const same = { query: "", category: null } as const;
    assert.equal(filtersReducer(same, { type: "categoryCleared" }), same);
  });
  it("limpiar con búsqueda y categoría vuelve a NO_FILTERS", () => {
    assert.equal(filtersReducer({ query: "x", category: "venta" }, { type: "filtersCleared" }), NO_FILTERS);
  });
  it("filtra por categoría y por texto (nombre, descripción o vendedor, sin importar mayúsculas)", () => {
    const list = [
      product({ id: "a", name: "Calculadora", seller: "Ana" }),
      product({ id: "b", name: "Bata", description: "Para laboratorio", seller: "Beto", category: "cambio" }),
      product({ id: "c", name: "Galletas", seller: "Carla", category: "comida" }),
    ];
    assert.deepEqual(filterProducts(list, { query: "  LABORA ", category: null }).map((p) => p.id), ["b"]);
    assert.deepEqual(filterProducts(list, { query: "carla", category: null }).map((p) => p.id), ["c"]);
    assert.deepEqual(filterProducts(list, { query: "", category: "venta" }).map((p) => p.id), ["a"]);
    assert.deepEqual(filterProducts(list, { query: "bata", category: "venta" }), []);
    assert.equal(filterProducts(list, NO_FILTERS).length, 3);
  });
  it("busca también por la categoría y no filtra productos cuando el texto empieza con @", () => {
    const list = [
      product({ id: "a", name: "Calculadora", seller: "Ana" }),
      product({ id: "c", name: "Galletas", seller: "Carla", category: "comida" }),
    ];
    assert.deepEqual(filterProducts(list, { query: "comidas", category: null }).map((p) => p.id), ["c"]);
    assert.equal(filterProducts(list, { query: "@ana", category: null }).length, 2);
    assert.deepEqual(filterProducts(list, { query: " @", category: "comida" }).map((p) => p.id), ["c"]);
  });
});

describe("modo del buscador", () => {
  it("con @ al inicio busca personas; sin @ vuelve a productos", () => {
    assert.deepEqual(modoDeBusqueda("bici"), { modo: "productos", termino: "bici" });
    assert.deepEqual(modoDeBusqueda("@"), { modo: "usuarios", termino: "" });
    assert.deepEqual(modoDeBusqueda("  @José_P "), { modo: "usuarios", termino: "jose_p" });
    assert.deepEqual(modoDeBusqueda("hola @ana"), { modo: "productos", termino: "hola @ana" });
  });
});

describe("barra de navegación por ruta", () => {
  it("marca la pestaña de cada ruta de pestañas", () => {
    assert.deepEqual(estadoBarraParaRuta("/"), { visible: true, activeTab: "home", notificaciones: false });
    assert.deepEqual(estadoBarraParaRuta("/profile"), { visible: true, activeTab: "profile", notificaciones: false });
    assert.equal(estadoBarraParaRuta("/chats").activeTab, "chats");
    assert.equal(estadoBarraParaRuta("/favorites").activeTab, "favorites");
    assert.equal(estadoBarraParaRuta("/create").activeTab, "create");
    assert.equal(estadoBarraParaRuta("/create").visible, false);
  });
  it("en notificaciones marca la campana y ninguna pestaña", () => {
    assert.deepEqual(estadoBarraParaRuta("/notificaciones"), { visible: true, activeTab: null, notificaciones: true });
  });
  it("en el perfil de otra persona se ve sin marcar nada", () => {
    assert.deepEqual(estadoBarraParaRuta("/user/abc123"), { visible: true, activeTab: null, notificaciones: false });
  });
  it("se oculta en conversación, publicación y editar perfil", () => {
    for (const ruta of ["/chat/uidA_uidB", "/product/p1", "/editar-perfil"]) {
      assert.equal(estadoBarraParaRuta(ruta).visible, false, ruta);
    }
  });
});

describe("onboarding", () => {
  it("son tres pasos: avatar, fondo y usuario", () => {
    assert.deepEqual([...PASOS_ONBOARDING], ["avatar", "fondo", "usuario"]);
  });
  it("retoma el paso guardado y vuelve al primero si el valor no sirve", () => {
    assert.equal(pasoDesdeIndice("2"), 2);
    assert.equal(pasoDesdeIndice(null), 0);
    assert.equal(pasoDesdeIndice("7"), 0);
    assert.equal(pasoDesdeIndice("1.5"), 0);
  });
  it("solo termina con un @username asignado", () => {
    assert.equal(puedeFinalizar("ana_p"), true);
    assert.equal(puedeFinalizar(null), false);
    assert.equal(puedeFinalizar(""), false);
  });
});

describe("membresía Premium", () => {
  it("solo se lee con plan premium y fecha de vencimiento", () => {
    assert.deepEqual(mapMembership({ plan: "premium", venceEn: ts(5000) }), { plan: "premium", expiresAt: 5000 });
    assert.equal(mapMembership({ plan: "gratis", venceEn: ts(5000) }), null);
    assert.equal(mapMembership({ plan: "premium" }), null);
    assert.equal(mapMembership(undefined), null);
  });
  it("está vigente hasta su vencimiento y vencida deja de contar", () => {
    const membresia = { plan: "premium" as const, expiresAt: 5000 };
    assert.equal(isMembershipActive(membresia, 4999), true);
    assert.equal(isMembershipActive(membresia, 5000), false);
    assert.equal(isMembershipActive(null, 0), false);
  });
});

describe("@username", () => {
  it("normaliza: sin @ inicial, sin espacios a los lados y en minúsculas", () => {
    assert.equal(normalizarUsername("  @@Emir_Polito "), "emir_polito");
    assert.equal(normalizarNombre(" Ángel Núñez "), "angel nunez");
  });
  it("valida formato, largo, letras, reservados e inapropiados", () => {
    assert.equal(validarUsername("emir_01"), null);
    assert.equal(validarUsername("ab"), "corto");
    assert.equal(validarUsername("a".repeat(21)), "largo");
    assert.equal(validarUsername("emir polito"), "caracteres");
    assert.equal(validarUsername("Emir"), "caracteres");
    assert.equal(validarUsername("emir.p"), "caracteres");
    assert.equal(validarUsername("1234_"), "sinLetras");
    assert.equal(validarUsername("admin"), "reservado");
    assert.equal(validarUsername("reloop"), "reservado");
    assert.equal(validarUsername("elputo1"), "inapropiado");
    assert.ok(PATRON_USERNAME.test("emir_01"));
  });
  it("sugiere un username válido a partir del nombre", () => {
    assert.equal(sugerirUsername("José Pérez"), "joseperez");
    assert.equal(sugerirUsername("José Pérez", "1234"), "joseperez1234");
    assert.equal(sugerirUsername("x".repeat(40), "1234").length, 20);
    assert.equal(validarUsername(sugerirUsername("Al")), null);
    assert.equal(validarUsername(sugerirUsername("Admin")), null);
    assert.equal(validarUsername(sugerirUsername("😀")), null);
  });
});

describe("reglas por categoría", () => {
  it("solo ventas y comidas se califican", () => {
    assert.deepEqual(
      (["venta", "cambio", "donacion", "mascota", "comida"] as const).map(allowsProductRating),
      [true, false, false, false, true],
    );
  });
  it("modo de precio por categoría", () => {
    assert.equal(categoryPriceMode("venta"), "required");
    assert.equal(categoryPriceMode("cambio"), "optional");
    assert.equal(categoryPriceMode("donacion"), "none");
  });
  it("etiquetas de precio", () => {
    assert.equal(formatProductPrice(product({ price: 120 })), "$120.00 MXN");
    assert.equal(formatProductPrice(product({ category: "donacion", price: 0 })), "Donación");
    assert.equal(formatProductPrice(product({ category: "cambio", price: 0 })), null);
    assert.equal(productBadgeLabel(product({ category: "cambio", price: 0 })), "Intercambios");
    // Con productos, el precio es el del más barato (sin "Desde", aunque cuesten distinto)
    const opcion = (id: string, price: number) => ({ id, name: id, description: "", price, imageUri: null });
    assert.equal(formatProductPrice(product({ price: 25, options: [opcion("a", 25), opcion("b", 40)] })), "$25.00 MXN");
    assert.equal(formatProductPrice(product({ price: 25, options: [opcion("a", 25), opcion("b", 25)] })), "$25.00 MXN");
    assert.equal(formatProductPrice(product({ price: 25, options: [opcion("a", 25)] })), "$25.00 MXN");
  });
  it("valoración del perfil: promedio de todas las reseñas (cada una pesa igual); sin reseñas, 0", () => {
    assert.equal(averageRatingLabel([]), "0");
    assert.equal(averageRatingLabel([product({ category: "donacion", rating: undefined, reviewCount: 0 })]), "0");
    assert.equal(averageRatingLabel([product({ rating: 5, reviewCount: 1 }), product({ rating: 4, reviewCount: 1 })]), "4.5");
    // 3 reseñas de 5 y 1 de 1: (15 + 1) / 4 = 4.0 (no el promedio de promedios, 3.0)
    assert.equal(averageRatingLabel([product({ rating: 5, reviewCount: 3 }), product({ rating: 1, reviewCount: 1 })]), "4.0");
    assert.equal(averageRatingLabel([product({ rating: 5, reviewCount: 2 }), product({ category: "cambio", rating: undefined, reviewCount: 0 })]), "5.0");
  });
});

describe("borrador de publicación", () => {
  it("exige nombre", () => {
    const r = validateDraft({ ...EMPTY_DRAFT, name: "   " });
    assert.equal(r.valid, false);
  });
  it("una venta exige precio válido (coma o punto) y no negativo", () => {
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "X", priceText: "" }).valid, false);
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "X", priceText: "-3" }).valid, false);
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "X", priceText: "abc" }).valid, false);
    assert.deepEqual(validateDraft({ ...EMPTY_DRAFT, name: "X", priceText: "12,5" }), { valid: true, price: 12.5, availableQuantity: 1, options: [] });
  });
  it("un intercambio acepta precio vacío; si se escribe debe ser válido", () => {
    assert.deepEqual(validateDraft({ ...EMPTY_DRAFT, name: "X", category: "cambio" }), { valid: true, price: 0, availableQuantity: 1, options: [] });
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "X", category: "cambio", priceText: "x" }).valid, false);
  });
  it("una donación ignora el precio escrito", () => {
    assert.deepEqual(validateDraft({ ...EMPTY_DRAFT, name: "X", category: "donacion", priceText: "99" }), { valid: true, price: 0, availableQuantity: 1, options: [] });
  });
  it("exige una cantidad disponible válida", () => {
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "X", quantityText: "0" }).valid, false);
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "X", quantityText: "2.5" }).valid, false);
    assert.deepEqual(
      validateDraft({ ...EMPTY_DRAFT, name: "X", category: "donacion", quantityText: "3" }),
      { valid: true, price: 0, availableQuantity: 3, options: [] },
    );
  });
  it("con productos: cada uno necesita nombre y precio, y la publicación cuesta lo del más barato", () => {
    const opcion = (key: string, name: string, priceText: string, description = "", quantityText = "1") => ({ key, name, description, priceText, quantityText, photo: null });
    // La publicación tiene la suma de lo que hay de cada producto
    assert.deepEqual(
      validateDraft({ ...EMPTY_DRAFT, name: "Refrescos", category: "comida", options: [opcion("a", " Cola ", "20", " Lata de 355 ml ", "5"), opcion("b", "Limón", "18")] }),
      { valid: true, price: 18, availableQuantity: 6, options: [{ id: "a", nombre: "Cola", descripcion: "Lata de 355 ml", precio: 20, disponibles: 5 }, { id: "b", nombre: "Limón", descripcion: "", precio: 18, disponibles: 1 }] },
    );
    // El de ejemplo que se deja vacío no cuenta (sin productos, se pide el precio de siempre)
    assert.deepEqual(
      validateDraft({ ...EMPTY_DRAFT, name: "R", category: "comida", priceText: "30", options: [opcion("a", "", "")] }),
      { valid: true, price: 30, availableQuantity: 1, options: [] },
    );
    // Cada producto necesita cuántos hay, entre 1 y 9999
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "R", options: [opcion("a", "Cola", "20", "", "")] }).valid, false);
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "R", options: [opcion("a", "Cola", "20", "", "0")] }).valid, false);
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "R", options: [opcion("a", "", "20")] }).valid, false);
    assert.equal(validateDraft({ ...EMPTY_DRAFT, name: "R", options: [opcion("a", "Cola", "x")] }).valid, false);
    // En categorías sin productos, los que hubiera no cuentan
    assert.deepEqual(validateDraft({ ...EMPTY_DRAFT, name: "R", category: "cambio", options: [opcion("a", "", "")] }).valid, true);
  });
  it("arma los datos a guardar con texto limpio y descripción por defecto", () => {
    const data = buildNewProduct(
      { ...EMPTY_DRAFT, name: "  Lámpara ", description: "  ", photos: ["file:///x.jpg"] },
      { ownerId: "u1", seller: "Ana", price: 150, availableQuantity: 3, imagenes: ["https://res.cloudinary.com/x/image/upload/v1/a.png"], opciones: [] },
    );
    assert.deepEqual(data, {
      ownerId: "u1", seller: "Ana", name: "Lámpara", description: "Sin descripción", category: "venta", price: 150, availableQuantity: 3,
      imageUrl: "https://res.cloudinary.com/x/image/upload/v1/a.png", imagenes: ["https://res.cloudinary.com/x/image/upload/v1/a.png"], opciones: [],
    });
  });

  it("guarda la ubicación solo si se escribió, sin espacios de más", () => {
    const base = { ownerId: "u1", seller: "Ana", price: 1, availableQuantity: 1, imagenes: [], opciones: [] };
    assert.equal(buildNewProduct({ ...EMPTY_DRAFT, name: "X", ubicacion: "  Edificio B " }, base).ubicacion, "Edificio B");
    assert.equal("ubicacion" in buildNewProduct({ ...EMPTY_DRAFT, name: "X", ubicacion: "   " }, base), false);
  });
});

describe("hora de las publicaciones", () => {
  const ahora = Date.UTC(2026, 10, 26, 12, 0, 0);
  const min = 60_000;
  it("dice hace cuánto se publicó, en minutos y horas", () => {
    assert.equal(formatPublicationTime(ahora - 20_000, ahora), "Hace un momento");
    assert.equal(formatPublicationTime(ahora - 5 * min, ahora), "Hace 5 min");
    assert.equal(formatPublicationTime(ahora - 59 * min, ahora), "Hace 59 min");
    assert.equal(formatPublicationTime(ahora - 60 * min, ahora), "Hace 1 h");
    assert.equal(formatPublicationTime(ahora - 23 * 60 * min, ahora), "Hace 23 h");
    assert.equal(formatPublicationTime(ahora - 48 * 60 * min, ahora), "Hace 2 días");
  });
});

describe("filas del inicio", () => {
  const two = [product({ id: "a", ownerId: "u1" }), product({ id: "b", ownerId: "u2" }), product({ id: "c", ownerId: "u3" })];
  const sinInsignia = new Set<string>();
  const tipos = (rows: ReturnType<typeof buildHomeFeedRows>) => rows.map((r) => r.type);
  it("orden: anuncios, categorías, destacadas y las normales con su título", () => {
    const lista = [product({ id: "x", ownerId: "u2" }), product({ id: "a", ownerId: "u1" }), product({ id: "y", ownerId: "u3" }), product({ id: "b", ownerId: "u1" })];
    const rows = buildHomeFeedRows(lista, "ready", new Set(["u1"]));
    assert.deepEqual(tipos(rows), ["ads", "categories", "featured", "sectionTitle", "products"]);
    assert.deepEqual(rows[2].type === "featured" && rows[2].products.map((p) => p.id), ["a", "b"]);
    assert.equal(homeRowKey(rows[2], 2), "featured");
    assert.deepEqual(rows[4].type === "products" && rows[4].products.map((p) => p.id), ["x", "y"]);
  });
  it("sin Premium no hay destacadas, aunque alguien tenga más de 3", () => {
    const lista = ["a", "b", "c", "d"].map((id) => product({ id, ownerId: "u1" }));
    assert.deepEqual(tipos(buildHomeFeedRows(lista, "ready", sinInsignia)).slice(2), ["sectionTitle", "products", "products"]);
  });
  it("sin anuncios no va su fila", () => {
    assert.deepEqual(tipos(buildHomeFeedRows(two, "ready", sinInsignia, false)).slice(0, 2), ["categories", "sectionTitle"]);
  });
  it("con solo destacadas no va el título de las normales", () => {
    assert.deepEqual(tipos(buildHomeFeedRows([product({ id: "a", ownerId: "u1" })], "ready", new Set(["u1"]))).slice(2), ["featured"]);
  });
  it("cargando: arriba lo de siempre y la espera", () => {
    assert.deepEqual(tipos(buildHomeFeedRows([], "loading", sinInsignia)), ["ads", "categories", "loading"]);
  });
  it("sin publicaciones: vacío; con error: error", () => {
    assert.deepEqual(tipos(buildHomeFeedRows([], "ready", sinInsignia)), ["ads", "categories", "empty"]);
    assert.deepEqual(tipos(buildHomeFeedRows([], "error", sinInsignia)), ["ads", "categories", "error"]);
  });
  it("con publicaciones: de dos en dos, aunque haya habido un error después", () => {
    const rows = buildHomeFeedRows(two, "error", sinInsignia);
    assert.deepEqual(tipos(rows), ["ads", "categories", "sectionTitle", "products", "products"]);
    assert.deepEqual(homeRowKey(rows[3], 3), "products-a");
    assert.equal(homeRowKey(rows[1], 1), "categories");
  });
});

describe("anuncios", () => {
  it("quedan 8 al mes: cuentan los propios desde el día 1, también uno sin hora aún", () => {
    const ahora = new Date(2026, 11, 21, 12).getTime();
    const anuncio = (ownerId: string, creadoEn: number) => ({
      id: String(creadoEn) + ownerId,
      ownerId,
      titulo: "t",
      descripcion: "",
      link: "https://a.com",
      imagenUrl: "x",
      creadoEn,
    });
    const lista = [
      anuncio("yo", new Date(2026, 11, 1, 0, 0).getTime()),
      anuncio("yo", new Date(2026, 11, 20).getTime()),
      anuncio("yo", 0),
      anuncio("yo", new Date(2026, 10, 30, 23, 59).getTime()),
      anuncio("otro", new Date(2026, 11, 5).getTime()),
    ];
    assert.equal(anunciosRestantes(lista, "yo", ahora), 5);
    assert.equal(anunciosRestantes([], "yo", ahora), 8);
    assert.equal(anunciosRestantes(Array.from({ length: 10 }, () => anuncio("yo", 0)), "yo", ahora), 0);
    assert.equal(renovacionAnuncios(ahora), "1 de enero");
    assert.equal(renovacionAnuncios(new Date(2026, 4, 3).getTime()), "1 de junio");
  });

  it("cada anuncio sale 48 horas desde que se crea", () => {
    const ahora = new Date(2026, 11, 21, 12, 0).getTime();
    const hora = 60 * 60 * 1000;
    const anuncio = (creadoEn: number) => ({ id: String(creadoEn), ownerId: "a", titulo: "t", descripcion: "", link: "https://a.com", imagenUrl: "x", creadoEn });
    assert.equal(VIDA_ANUNCIO_MS, 48 * hora);
    assert.equal(anuncioVigente(anuncio(ahora - 47 * hora), ahora), true);
    assert.equal(anuncioVigente(anuncio(ahora - 48 * hora), ahora), false);
    assert.equal(anuncioVigente(anuncio(0), ahora), true);
    const lista = [anuncio(ahora - 10 * hora), anuncio(ahora - 40 * hora), anuncio(ahora - 50 * hora), anuncio(0)];
    assert.equal(proximoVencimientoAnuncio(lista, ahora), ahora + 8 * hora);
    assert.equal(proximoVencimientoAnuncio([anuncio(0)], ahora), null);
  });

  const listo = { foto: "file://a.jpg", titulo: " Clases ", descripcion: "", link: "instagram.com/ana" };
  it("el link se guarda siempre con https", () => {
    assert.equal(normalizarLink("instagram.com/ana"), "https://instagram.com/ana");
    assert.equal(normalizarLink("http://x.com"), "https://x.com");
    assert.equal(normalizarLink("https://wa.me/521"), "https://wa.me/521");
  });
  it("un texto que no es link no pasa", () => {
    assert.equal(normalizarLink(""), null);
    assert.equal(normalizarLink("hola"), null);
    assert.equal(normalizarLink("mi pagina.com"), null);
  });
  it("válido: devuelve los textos limpios", () => {
    const r = validarAnuncio(listo);
    assert.ok(r.valido);
    assert.deepEqual(r.valido && r.datos, { titulo: "Clases", descripcion: "", link: "https://instagram.com/ana" });
  });
  it("faltan imagen, título o link", () => {
    assert.equal(validarAnuncio({ ...listo, foto: null }).valido, false);
    assert.equal(validarAnuncio({ ...listo, titulo: "  " }).valido, false);
    assert.equal(validarAnuncio({ ...listo, link: "hola" }).valido, false);
  });
});

describe("búsqueda de chats", () => {
  const chat = (over: Partial<Chat>): Chat => ({
    id: "c", otherId: "o", name: "Beto", lastMessage: null, unread: false, readAt: 0, otherReadAt: 0, updatedAt: 0, deletedAt: 0, hidden: false, ...over,
  });
  const chats = [
    chat({ id: "1", name: "Beto", productId: "p1" }),
    chat({ id: "2", name: "Carla", lastMessage: { text: "nos vemos mañana", from: "them", time: 1, hasImages: false } }),
  ];
  it("sin texto devuelve todos en el mismo orden", () => {
    assert.deepEqual(filterChats(chats, [], "  ").map((c) => c.id), ["1", "2"]);
  });
  it("busca por contacto, producto o último mensaje", () => {
    const products = [product({ id: "p1", name: "Calculadora" })];
    assert.deepEqual(filterChats(chats, products, "carla").map((c) => c.id), ["2"]);
    assert.deepEqual(filterChats(chats, products, "calcu").map((c) => c.id), ["1"]);
    assert.deepEqual(filterChats(chats, products, "MAÑANA").map((c) => c.id), ["2"]);
    assert.deepEqual(filterChats(chats, products, "zzz"), []);
  });
});

describe("mapeo de publicaciones", () => {
  it("promedio = estrellas de reseñas / reseñas; isMine según el uid; fecha del servidor", () => {
    const p = mapProduct(snap("p1", {
      ownerId: "u1", name: "Calc", category: "venta", price: 280, imageUrl: "https://x/y.png", seller: "Ana",
      description: "d", distance: "0.0 km", resenasTotal: 9, resenasCount: 2, creadoEn: ts(5000),
    }), "u1");
    assert.equal(p?.rating, 4.5);
    assert.equal(p?.reviewCount, 2);
    assert.deepEqual(p?.images, ["https://x/y.png"]);
    assert.equal(p?.isMine, true);
    assert.equal(p?.createdAt, 5000);
    assert.equal(p?.imageUri, "https://x/y.png");
    assert.equal(mapProduct(snap("p1", { ownerId: "u1", name: "x", category: "venta", ratingTotal: 5, ratingCount: 1 }), "otro")?.isMine, false);
  });
  it("el 5.0 inicial de antes (ratingTotal) ya no cuenta: sin reseñas no hay promedio", () => {
    const p = mapProduct(snap("p3", { ownerId: "u1", name: "x", category: "venta", ratingTotal: 5, ratingCount: 1 }), "u9");
    assert.equal(p?.rating, undefined);
    assert.equal(p?.reviewCount, 0);
  });
  it("fotos (hasta 5) y productos; los mal formados se descartan", () => {
    const p = mapProduct(snap("p4", {
      ownerId: "u1", name: "Refrescos", category: "comida", imageUrl: "https://a",
      imagenes: ["https://a", "https://b", 3, "https://c", "https://d", "https://e", "https://f"],
      opciones: [{ id: "o1", nombre: "Cola", descripcion: "Lata", precio: 20, imagenUrl: "https://c", disponibles: 7 }, { nombre: "Sin precio" }, { nombre: "Limón", precio: 18 }],
    }), "u9");
    assert.deepEqual(p?.images, ["https://a", "https://b", "https://c", "https://d", "https://e"]);
    // Los de antes no traen cuántos hay
    assert.deepEqual(p?.options, [
      { id: "o1", name: "Cola", description: "Lata", price: 20, imageUri: "https://c", available: 7 },
      { id: "2", name: "Limón", description: "", price: 18, imageUri: null },
    ]);
  });
  it("categorías sin calificación no traen promedio aunque haya datos", () => {
    const p = mapProduct(snap("p2", { ownerId: "u1", name: "Libreta", category: "donacion", ratingTotal: 0, ratingCount: 0 }), "u9");
    assert.equal(p?.rating, undefined);
    assert.equal("rating" in (p ?? {}), false);
  });
  it("documentos mal formados se descartan", () => {
    assert.equal(mapProduct(snap("x", undefined), "u"), null);
    assert.equal(mapProduct(snap("x", { name: "a", category: "armas" }), "u"), null);
    assert.equal(mapProduct(snap("x", { category: "venta" }), "u"), null);
  });
  it("conserva una publicación agotada con cero unidades", () => {
    assert.equal(
      mapProduct(
        snap("agotado", {
          ownerId: "u1",
          name: "Calc",
          category: "venta",
          availableQuantity: 0,
        }),
        "u1",
      )?.availableQuantity,
      0,
    );
  });
  it("un servidor aún sin hora (escritura pendiente) no rompe la fecha", () => {
    assert.equal(mapProduct(snap("x", { name: "a", category: "venta", creadoEn: null }), "u")?.createdAt, 0);
  });
  it("reseñas con valores por defecto (estrellas entre 1 y 5)", () => {
    assert.deepEqual(mapReview(snap("u2", { autor: "Beto", estrellas: 4, texto: "Rico", creadoEn: ts(7) })),
      { autorId: "u2", autor: "Beto", estrellas: 4, texto: "Rico", creadaEn: 7 });
    assert.deepEqual(mapReview(snap("u3", { estrellas: 9 })), { autorId: "u3", autor: "Usuario", estrellas: 5, texto: "", creadaEn: 0 });
  });
});

describe("mapeo de chats", () => {
  it("el id de un chat es el mismo para las dos personas", () => {
    assert.equal(chatIdFor("b", "a"), chatIdFor("a", "b"));
    assert.equal(chatIdFor("b", "a"), "a_b");
  });
  it("mensaje de interés", () => {
    assert.equal(introMessageFor({ name: "Lámpara" }), 'Hola, me interesa "Lámpara".');
  });
  const base = {
    participants: ["a", "b"], names: { a: "Ana", b: "Beto" }, productId: "p1", actualizadoEn: ts(900),
  };
  it("ve a la otra persona, su nombre y el último mensaje propio o ajeno", () => {
    const mine = mapChat(snap("a_b", { ...base, lastMessage: { text: "hola", from: "a", hasImages: false, time: ts(100) }, reads: { a: ts(100) } }), "a");
    assert.equal(mine?.otherId, "b");
    assert.equal(mine?.name, "Beto");
    assert.equal(mine?.lastMessage?.from, "me");
    assert.equal(mine?.unread, false);
    assert.equal(mine?.productId, "p1");
    assert.equal(mine?.updatedAt, 900);
    assert.equal(mapChat(snap("a_b", base), "b")?.name, "Ana");
  });
  it("sin leer: último mensaje del otro posterior a la lectura", () => {
    const theirs = { text: "¿y?", from: "b", hasImages: true, time: ts(500) };
    assert.equal(mapChat(snap("a_b", { ...base, lastMessage: theirs, reads: { a: ts(400) } }), "a")?.unread, true);
    assert.equal(mapChat(snap("a_b", { ...base, lastMessage: theirs, reads: { a: ts(500) } }), "a")?.unread, false);
    assert.equal(mapChat(snap("a_b", { ...base, lastMessage: theirs }), "a")?.unread, true);
    assert.equal(mapChat(snap("a_b", { ...base, lastMessage: theirs }), "a")?.lastMessage?.hasImages, true);
  });
  it("quien pidió la calificación ve el mensaje de antes; la otra persona, la solicitud", () => {
    const previo = { text: "gracias", from: "b", hasImages: false, time: 300 };
    const lastMessage = { text: "⭐ ¿Me ayudas con una calificación?", from: "a", hasImages: false, time: ts(400), previo };
    const vendedor = mapChat(snap("a_b", { ...base, lastMessage, reads: { a: ts(400) } }), "a");
    assert.equal(vendedor?.lastMessage?.text, "gracias");
    assert.equal(vendedor?.lastMessage?.from, "them");
    assert.equal(vendedor?.lastMessage?.time, 300);
    assert.equal(vendedor?.unread, false);
    const comprador = mapChat(snap("a_b", { ...base, lastMessage, reads: { b: ts(300) } }), "b");
    assert.equal(comprador?.lastMessage?.text, "⭐ ¿Me ayudas con una calificación?");
    assert.equal(comprador?.unread, true);
  });
  it("sin mensajes no hay nada sin leer; sin producto no hay productId", () => {
    const empty = mapChat(snap("a_b", { participants: ["a", "b"], names: {}, lastMessage: null, productId: null }), "a");
    assert.equal(empty?.lastMessage, null);
    assert.equal(empty?.unread, false);
    assert.equal(empty?.name, "Usuario");
    assert.equal("productId" in (empty ?? {}), false);
  });
  it("documentos sin participantes se descartan", () => {
    assert.equal(mapChat(snap("x", { names: {} }), "a"), null);
    assert.equal(mapChat(snap("x", undefined), "a"), null);
  });
  it("mensajes: de quién, texto, hora y fotos", () => {
    assert.deepEqual(mapMessage(snap("m1", { from: "a", text: "hola", images: [], creadoEn: ts(3) }), "a"), { id: "m1", from: "me", text: "hola", time: 3 });
    const withImages = mapMessage(snap("m2", { from: "b", text: "", images: ["https://x/1.png", 5, "https://x/2.png"], creadoEn: ts(4) }), "a");
    assert.equal(withImages.from, "them");
    assert.deepEqual(withImages.images, ["https://x/1.png", "https://x/2.png"]);
  });
  it("lee la tarjeta de un mensaje (color desconocido → negro) e ignora una incompleta", () => {
    const conTarjeta = mapMessage(snap("m3", { from: "a", text: "💳", images: [], tarjeta: { institucion: "BBVA", clave: "012180001234567891", beneficiario: "ANA", color: "dorado" }, creadoEn: ts(5) }), "a");
    assert.deepEqual(conTarjeta.tarjeta, { institucion: "BBVA", clave: "012180001234567891", beneficiario: "ANA", color: "negro" });
    assert.equal(mapMessage(snap("m4", { from: "a", text: "x", images: [], tarjeta: { beneficiario: "ANA" }, creadoEn: ts(6) }), "a").tarjeta, undefined);
  });
});

describe("formato de tarjetas", () => {
  it("clave: solo dígitos, espacios cada 4 y máximo 18", () => {
    assert.equal(formatearClave("0121-8000 1234 5678 9199"), "0121 8000 1234 5678 91");
    assert.equal(formatearClave("01218"), "0121 8");
  });
  it("beneficiario e institución en mayúsculas, sin dobles espacios", () => {
    assert.equal(formatearBeneficiario(" ana  pérez 3"), "ANA PÉREZ ");
    assert.equal(formatearBeneficiario("x".repeat(40)).length, 26);
    assert.equal(formatearInstitucion("banco  azteca 2!"), "BANCO AZTECA 2");
  });
  it("clave enmascarada salvo los últimos 4", () => {
    assert.equal(claveEnTarjeta("012180001234560806", false), "•••• •••• •••• 0806");
    assert.equal(claveEnTarjeta("012180001234560806", true), "0121 8000 1234 5608 06");
  });
  it("nombre propio para la funda", () => {
    assert.equal(nombrePropio("SAURABH CHAUHAN"), "Saurabh Chauhan");
  });
  it("qué falta para guardar y qué se copia", () => {
    const datos = { institucion: "BBVA", clave: "0121 8000 1234 5678 91", beneficiario: "ANA" };
    assert.equal(faltanteTarjeta(datos), null);
    assert.match(faltanteTarjeta({ ...datos, institucion: " " }) ?? "", /institución/);
    assert.match(faltanteTarjeta({ ...datos, clave: "0121" }) ?? "", /18 dígitos/);
    assert.match(faltanteTarjeta({ ...datos, beneficiario: "" }) ?? "", /beneficiario/);
    assert.equal(
      textoParaCopiar({ institucion: "BBVA", clave: "012180001234567891", beneficiario: "ANA", color: "rojo" }),
      "Beneficiario: ANA\nInstitución: BBVA\nCLABE: 012180001234567891",
    );
  });
});

describe("mapeo de perfiles", () => {
  it("el perfil por defecto usa el nombre (máx. 30)", () => {
    assert.equal(defaultProfile("x".repeat(40)).name.length, 30);
    assert.deepEqual(defaultProfile("Ana"), { photo: null, orb: null, cover: null, name: "Ana", username: null, description: "", color: "azul", pills: [], tarjeta: { fondo: null, texto: null, imagen: null, destacado: null, nota: null, colorDestacado: null, colorNota: null }, stickers: [], onboardingPendiente: false });
  });
  it("valores seguros para campos que faltan o están mal", () => {
    const p = mapProfile({ nombre: "", color: "negro", etiquetas: [{ id: "1", text: "Mate", color: "rosa", icon: "work" }, { id: 2 }, "x"], stickers: ["sticker-1", 3] }, "Respaldo");
    assert.equal(p.name, "Respaldo");
    assert.equal(p.color, "azul");
    assert.deepEqual(p.pills, [{ id: "1", text: "Mate", color: "rosa", icon: "work" }]);
    assert.deepEqual(p.stickers, ["sticker-1"]);
    assert.equal(p.photo, null);
    assert.equal(p.cover, null);
  });
  it("de un perfil con más etiquetas de las permitidas solo se leen las primeras 2", () => {
    const etiquetas = ["a", "b", "c", "d"].map((id) => ({ id, text: id, color: "azul" }));
    assert.deepEqual(mapProfile({ nombre: "Ana", etiquetas }, "Ana").pills.map((x) => x.id), ["a", "b"]);
  });
  it("la imagen de fondo se lee y se guarda como `fondoUrl`", () => {
    const url = "https://res.cloudinary.com/demo/image/upload/v1/fondo.png";
    assert.equal(mapProfile({ fondoUrl: url }, "Ana").cover, url);
    assert.equal(toProfileDocument({ ...defaultProfile("Ana"), cover: url }).fondoUrl, url);
    assert.equal("fondoUrl" in toProfileDocument(defaultProfile("Ana")), false);
  });
  it("al guardar no se escribe `icon: undefined` (Firestore lo rechaza)", () => {
    const doc = toProfileDocument({ ...defaultProfile("Ana"), pills: [{ id: "1", text: "Mate", color: "azul", icon: undefined }] });
    assert.deepEqual(doc.etiquetas, [{ id: "1", text: "Mate", color: "azul" }]);
    assert.equal("icon" in doc.etiquetas[0], false);
  });
  it("el avatar orbe se lee solo si es un índice válido y se escribe solo si existe", () => {
    assert.equal(mapProfile({ orbe: 3 }, "Ana").orb, 3);
    assert.equal(mapProfile({ orbe: 10 }, "Ana").orb, null);
    assert.equal(mapProfile({ orbe: "3" }, "Ana").orb, null);
    assert.equal(toProfileDocument({ ...defaultProfile("Ana"), orb: 9 }).orbe, 9);
    assert.equal("orbe" in toProfileDocument(defaultProfile("Ana")), false);
  });
  it("lee el username solo si tiene formato válido y nunca lo escribe al guardar el perfil", () => {
    assert.equal(mapProfile({ usernameNormalized: "ana_p" }, "Ana").username, "ana_p");
    assert.equal(mapProfile({ usernameNormalized: "Ana P" }, "Ana").username, null);
    assert.equal(mapProfile({}, "Ana").username, null);
    const doc = toProfileDocument({ ...defaultProfile("Ángela Ruiz"), username: "angela" });
    assert.equal("username" in doc, false);
    assert.equal("usernameNormalized" in doc, false);
    assert.equal(doc.nombreNormalizado, "angela ruiz");
  });
  it("el onboarding solo está pendiente si la ficha lo marca (las antiguas no lo tienen)", () => {
    assert.equal(mapProfile({ onboardingPendiente: true }, "Ana").onboardingPendiente, true);
    assert.equal(mapProfile({}, "Ana").onboardingPendiente, false);
    assert.equal("onboardingPendiente" in toProfileDocument({ ...defaultProfile("Ana"), onboardingPendiente: true }), false);
  });
  it("detecta fichas antiguas (con correo o incompletas)", () => {
    const current = { ...toProfileDocument(defaultProfile("Ana")), uid: "a" };
    assert.equal(isCurrentProfileDocument(current), true);
    assert.equal(isCurrentProfileDocument({ ...current, correo: "a@b.c" }), false);
    assert.equal(isCurrentProfileDocument({ uid: "a", nombre: "Ana", correo: "a@b.c" }), false);
    const { nombreNormalizado: _omitido, ...sinNombreNormalizado } = current;
    assert.equal(isCurrentProfileDocument(sinNombreNormalizado), false);
  });
  it("gradiente de cabecera usa el color específico de cada perfil y termina transparente", () => {
    const cabeceraVerde = gradienteHeader("verde", false);
    assert.equal(cabeceraVerde[0], TEMAS.verde.gradientLight[0]);
    assert.match(cabeceraVerde[3], /00$/);

    const cabeceraNaranja = gradienteHeader("naranja", false);
    assert.equal(cabeceraNaranja[0], TEMAS.naranja.gradientLight[0]);
  });
  it("el botón de acción tiene un único estilo fijo (sin color de tema)", () => {
    assert.equal(ESTILO_BOTON_ACCION.colors.length, 3);
    assert.equal(ESTILO_BOTON_ACCION.shadowColor, "#2563EB");
  });
});

describe("imágenes", () => {
  const url = "https://res.cloudinary.com/demo/image/upload/v1/foto.png";
  it("pide ancho redondeado hacia arriba con formato y calidad automáticos", () => {
    assert.equal(optimizedImageUrl(url, 366), "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_400/v1/foto.png");
    assert.match(optimizedImageUrl(url, 20) ?? "", /w_100\//);
  });
  it("deja igual lo que no es de Cloudinary", () => {
    assert.equal(optimizedImageUrl("file:///tmp/a.jpg", 400), "file:///tmp/a.jpg");
    assert.equal(optimizedImageUrl(null, 400), null);
  });
  it("distingue fotos ya subidas de locales", () => {
    assert.equal(isRemoteImage(url), true);
    assert.equal(isRemoteImage("file:///a.jpg"), false);
    assert.equal(isRemoteImage("blob:http://localhost/abc"), false);
  });
});

describe("utilidades", () => {
  it("precio con coma o punto", () => {
    assert.equal(parsePrice("12,5"), 12.5);
    assert.equal(parsePrice(" 7 "), 7);
    assert.equal(parsePrice(""), null);
    assert.equal(parsePrice("-1"), null);
    assert.equal(parsePrice("x"), null);
  });
  it("iniciales", () => {
    assert.equal(getInitials("ana pérez gómez"), "AP");
    assert.equal(getInitials("  "), "");
  });
  it("credenciales", () => {
    assert.equal(isValidEmail("a@b.co"), true);
    assert.equal(isValidEmail("a@b"), false);
    assert.deepEqual(validarPorCampo("", ""), {
      emailError: "Ingresa tu correo",
      passwordError: "Ingresa tu contraseña",
    });
    assert.deepEqual(validarPorCampo("a@b", "123"), {
      emailError: "Correo no válido",
      passwordError: "Mínimo 6 caracteres",
    });
    assert.deepEqual(validarPorCampo(" a@b.co ", "123456"), {
      emailError: "",
      passwordError: "",
    });
  });
});

describe("avatares orbe", () => {
  it("hay 10 y solo sus índices son válidos", () => {
    assert.equal(ORBES.length, 10);
    assert.equal(isOrb(0), true);
    assert.equal(isOrb(9), true);
    assert.equal(isOrb(10), false);
    assert.equal(isOrb(-1), false);
    assert.equal(isOrb(1.5), false);
    assert.equal(isOrb(null), false);
  });
});

describe("notificaciones", () => {
  const actor = { id: "b", name: "Beto", photo: null, orb: 2 };
  const notification = (over: Partial<AppNotification> = {}): AppNotification => ({
    id: "seguidor_b", type: "seguidor", actorId: "b", actorName: "Beto", actorPhoto: null,
    actorOrb: null, read: false, createdAt: 0, ...over,
  });

  it("el id es fijo por persona y motivo", () => {
    assert.equal(notificationIdFor("b", { type: "seguidor" }), "seguidor_b");
    assert.equal(notificationIdFor("b", { type: "mensaje", chatId: "a_b", text: "Hola" }), "mensaje_b");
    assert.equal(notificationIdFor("b", { type: "favorito", productId: "p1", productName: "Calculadora" }), "favorito_b_p1");
    assert.equal(notificationIdFor("b", { type: "comentario", productId: "p1", productName: "Calculadora" }), "comentario_b_p1");
  });
  it("cada tipo lleva a su destino", () => {
    assert.deepEqual(notificationTarget(notification()), { screen: "user", id: "b" });
    assert.deepEqual(notificationTarget(notification({ type: "favorito", productId: "p1" })), { screen: "product", id: "p1" });
    assert.deepEqual(notificationTarget(notification({ type: "comentario", productId: "p1" })), { screen: "product", id: "p1" });
    assert.deepEqual(notificationTarget(notification({ type: "mensaje", chatId: "a_b" })), { screen: "chat", id: "a_b" });
    assert.equal(notificationTarget(notification({ type: "mensaje" })), null);
  });
  it("el texto describe lo que pasó", () => {
    assert.equal(notificationMessage(notification()), "empezó a seguirte");
    assert.equal(notificationMessage(notification({ type: "favorito", productName: "Calculadora" })), 'guardó "Calculadora" en sus favoritos');
    assert.equal(notificationMessage(notification({ type: "comentario", productName: "Calculadora", text: "¿Precio?" })), 'comentó en "Calculadora": ¿Precio?');
    assert.equal(notificationMessage(notification({ type: "mensaje", text: "Hola" })), "Hola");
    assert.equal(notificationMessage(notification({ type: "mensaje" })), "te envió un mensaje");
  });
  it("el contador muestra 9+ a partir de diez", () => {
    assert.equal(unreadBadgeLabel(1), "1");
    assert.equal(unreadBadgeLabel(9), "9");
    assert.equal(unreadBadgeLabel(10), "9+");
  });
  it("agrupa por antigüedad y omite las secciones vacías", () => {
    const now = new Date(2026, 10, 12, 15, 0).getTime();
    const hour = 60 * 60 * 1000;
    const sections = groupNotifications(
      [
        notification({ id: "hoy", createdAt: now - hour }),
        notification({ id: "ayer", createdAt: now - 20 * hour }),
        notification({ id: "vieja", createdAt: now - 30 * 24 * hour }),
      ],
      now,
    );
    assert.deepEqual(sections.map((s) => [s.title, s.data.map((n) => n.id)]), [["Hoy", ["hoy"]], ["Ayer", ["ayer"]], ["Anteriores", ["vieja"]]]);
    assert.deepEqual(groupNotifications([], now), []);
  });
  it("antigüedad corta", () => {
    const now = 1_000_000_000_000;
    assert.equal(formatNotificationTime(now - 20_000, now), "ahora");
    assert.equal(formatNotificationTime(now - 5 * 60_000, now), "5 min");
    assert.equal(formatNotificationTime(now - 3 * 3_600_000, now), "3 h");
    assert.equal(formatNotificationTime(now - 2 * 86_400_000, now), "2 d");
  });
  it("al enviar recorta el texto y solo guarda fotos https", () => {
    const doc = toNotificationDocument({ ...actor, photo: "file:///a.jpg" }, { type: "mensaje", chatId: "a_b", text: "x".repeat(200) });
    assert.equal(doc.texto?.length, 120);
    assert.equal(doc.actorFoto, null);
    assert.equal(doc.actorOrbe, 2);
    assert.equal(doc.chatId, "a_b");
    const follow = toNotificationDocument({ ...actor, photo: "https://res.cloudinary.com/demo/a.png" }, { type: "seguidor" });
    assert.deepEqual(follow, { tipo: "seguidor", actorId: "b", actorNombre: "Beto", actorFoto: "https://res.cloudinary.com/demo/a.png", actorOrbe: 2 });
  });
  it("lee un documento y descarta los que no tienen la forma esperada", () => {
    const n = mapNotification(snap("favorito_b_p1", { tipo: "favorito", actorId: "b", actorNombre: "Beto", actorFoto: null, actorOrbe: 12, productId: "p1", productName: "Calculadora", leida: false, creadoEn: ts(5000) }));
    assert.deepEqual(n, { id: "favorito_b_p1", type: "favorito", actorId: "b", actorName: "Beto", actorPhoto: null, actorOrb: null, productId: "p1", productName: "Calculadora", read: false, createdAt: 5000 });
    assert.equal(mapNotification(snap("x", { tipo: "oferta", actorId: "b" })), null);
    assert.equal(mapNotification(snap("x", undefined)), null);
  });
});

describe("pedidos", () => {
  const items = [{ nombre: "Cola", precio: 20, cantidad: 2 }, { nombre: "Limón", precio: 18.5, cantidad: 1 }];
  it("total, dinero y el texto para la lista de chats", () => {
    assert.equal(totalDe(items), 58.5);
    assert.equal(formatearDinero(1234.5), "$1,234.50");
    const pedido = { productoId: "p", producto: "Refrescos", items, total: 58.5, metodo: "efectivo" as const, nota: "Edificio B" };
    assert.equal(textoPedido(pedido), "🧾 Pedido: 3 productos · $58.50");
  });
  it("qué falta para mandarlo: productos, método y descripción obligatoria", () => {
    assert.match(faltantePedido({ items: [], metodo: "efectivo", nota: "x" }) ?? "", /producto/);
    assert.match(faltantePedido({ items, metodo: null, nota: "x" }) ?? "", /pagar/);
    assert.match(faltantePedido({ items, metodo: "transferencia", nota: "  " }) ?? "", /descripción/);
    assert.equal(faltantePedido({ items, metodo: "transferencia", nota: "Edificio B" }), null);
  });
  it("lee el pedido de un mensaje y descarta lo mal formado", () => {
    const valido = { productoId: "p", producto: "R", items: [...items, { nombre: 3 }], total: 58.5, metodo: "transferencia", nota: "n" };
    assert.deepEqual(leerPedido(valido)?.items, items);
    assert.deepEqual(
      leerPedido({
        ...valido,
        items: [{ nombre: "Cola", precio: 20, cantidad: 1, opcionId: "cola" }],
      })?.items,
      [{ opcionId: "cola", nombre: "Cola", precio: 20, cantidad: 1 }],
    );
    assert.equal(leerPedido({ ...valido, metodo: "cripto" }), undefined);
    assert.equal(leerPedido(null), undefined);
    assert.equal(leerPedido(valido)?.estado, undefined);
    assert.equal(leerPedido({ ...valido, estado: "aceptado" })?.estado, "aceptado");
    assert.equal(leerPedido({ ...valido, estado: "otro" })?.estado, undefined);
    assert.equal(
      leerPedido({ ...valido, inventarioAplicado: true })?.inventarioAplicado,
      true,
    );
  });
  it("lo que le llega al comprador cuando el vendedor responde", () => {
    assert.equal(textoRespuestaPedido("aceptado", "Postres"), "✅ Aceptó tu pedido de Postres");
    assert.equal(textoRespuestaPedido("rechazado", "Postres"), "❌ Rechazó tu pedido de Postres");
  });
  it("descuenta existencias y detecta cuándo se agota una publicación", () => {
    const cambio = cambiarInventarioPorPedido(
      { name: "Calculadora", price: 10, availableQuantity: 2, options: [] },
      {
        productoId: "p",
        producto: "Calculadora",
        items: [
          { opcionId: "principal", nombre: "Calculadora", precio: 10, cantidad: 2 },
        ],
        total: 20,
        metodo: "efectivo",
        nota: "Edificio B",
      },
      "descontar",
    );
    assert.equal(cambio.availableQuantity, 0);
    assert.equal(cambio.agotado, true);
  });
  it("descuenta la opción solicitada y puede restaurarla al revertir la aceptación", () => {
    const inventario = {
      name: "Bebidas",
      price: 0,
      availableQuantity: 3,
      options: [
        { id: "cola", name: "Cola", description: "", price: 20, imageUri: null, available: 2 },
        { id: "limon", name: "Limón", description: "", price: 18, imageUri: null, available: 1 },
      ],
    };
    const pedido = {
      productoId: "p",
      producto: "Bebidas",
      items: [{ opcionId: "cola", nombre: "Cola", precio: 20, cantidad: 2 }],
      total: 40,
      metodo: "efectivo" as const,
      nota: "Edificio B",
    };
    const descontado = cambiarInventarioPorPedido(
      inventario,
      pedido,
      "descontar",
    );
    assert.equal(descontado.availableQuantity, 1);
    assert.equal(descontado.options[0].available, 0);
    assert.equal(descontado.agotado, false);
    const restaurado = cambiarInventarioPorPedido(
      { ...inventario, ...descontado },
      pedido,
      "restaurar",
    );
    assert.equal(restaurado.availableQuantity, 3);
    assert.equal(restaurado.options[0].available, 2);
  });
  it("no deja aceptar pedidos que superen las existencias", () => {
    assert.throws(
      () =>
        cambiarInventarioPorPedido(
          { name: "Calculadora", price: 10, availableQuantity: 1, options: [] },
          {
            productoId: "p",
            producto: "Calculadora",
            items: [
              { opcionId: "principal", nombre: "Calculadora", precio: 10, cantidad: 2 },
            ],
            total: 20,
            metodo: "efectivo",
            nota: "Edificio B",
          },
          "descontar",
        ),
      /suficientes unidades/,
    );
  });
});

describe("reseñas", () => {
  it("palabras de las estrellas, qué falta y la solicitud del chat", () => {
    assert.equal(etiquetaEstrellas(5), "Excelente");
    assert.equal(etiquetaEstrellas(0), "Sin calificar");
    assert.match(faltanteResena({ estrellas: 0, texto: "x" }) ?? "", /estrellas/);
    assert.equal(faltanteResena({ estrellas: 4, texto: " " }), null);
    assert.equal(faltanteResena({ estrellas: 4, texto: "Rico" }), null);
    assert.deepEqual(leerSolicitud({ productoId: "p", producto: "R" }), { productoId: "p", producto: "R" });
    assert.equal(leerSolicitud({ productoId: 1 }), undefined);
  });
});

describe("mapa del campus: geometría y distancias", () => {
  it("la distancia en línea recta es la correcta", () => {
    const base = CAMPUS_CENTRO;
    // 0.001° de latitud son ~111.2 m en cualquier lugar
    const norte = { latitude: base.latitude + 0.001, longitude: base.longitude };
    assert.ok(Math.abs(distanciaMetros(base, norte) - 111.2) < 0.5);
    // 0.001° de longitud a 18° de latitud son ~105.7 m
    const este = { latitude: base.latitude, longitude: base.longitude + 0.001 };
    assert.ok(Math.abs(distanciaMetros(base, este) - 105.7) < 0.5);
    assert.equal(distanciaMetros(base, base), 0);
    assert.ok(Math.abs(largoLineaMetros([base, norte, { ...norte, longitude: norte.longitude + 0.001 }]) - 216.9) < 1);
  });

  it("el campus incluye su interior y unos 100 m alrededor, y nada más", () => {
    assert.ok(estaDentroDePoligono(CAMPUS_CENTRO, CAMPUS_POLIGONO));
    assert.ok(estaEnCampus(CAMPUS_CENTRO));
    const punta = CAMPUS_POLIGONO[CAMPUS_POLIGONO.length - 1];
    // ~50 m al norte de la esquina más al norte: dentro del margen
    assert.ok(estaEnCampus({ latitude: punta.latitude + 0.00045, longitude: punta.longitude }));
    // ~135 m: fuera
    assert.ok(!estaEnCampus({ latitude: punta.latitude + 0.0012, longitude: punta.longitude }));
    assert.ok(!estaEnCampus({ latitude: 19.43, longitude: -99.13 }));
    // Sin margen, solo el polígono
    assert.ok(!estaEnCampus({ latitude: punta.latitude + 0.00045, longitude: punta.longitude }, 0));
    // Todo punto del campus cabe en la caja que revisan las reglas
    assert.ok(CAMPUS_POLIGONO.every(estaEnCajaDelCampus));
    assert.ok(!estaEnCajaDelCampus({ latitude: 18.06, longitude: -94.4 }));
  });

  it("formatos legibles de distancia y tiempo", () => {
    assert.equal(formatearDistancia(4), "a unos pasos");
    assert.equal(formatearDistancia(123), "125 m");
    assert.equal(formatearDistancia(1540), "1.5 km");
    assert.equal(formatearDuracion(20), "1 min");
    assert.equal(formatearDuracion(190), "3 min");
  });
});

describe("mapa del campus: rutas a pie", () => {
  const desde = { latitude: 18.0483577, longitude: -94.4013879 };
  const hasta = { latitude: 18.0474, longitude: -94.402 };
  const respuesta = {
    code: "Ok",
    routes: [
      {
        distance: 165.7,
        duration: 132.7,
        geometry: { coordinates: [[-94.401531, 18.048715], [-94.402458, 18.048384], [-94.40231, 18.047911]] as [number, number][] },
      },
    ],
  };

  it("une la ruta con los puntos reales y suma esos tramos a la distancia", () => {
    const ruta = rutaDesdeRespuesta(respuesta, desde, hasta);
    assert.ok(ruta);
    assert.equal(ruta.aproximada, false);
    assert.deepEqual(ruta.puntos[0], desde);
    assert.deepEqual(ruta.puntos[ruta.puntos.length - 1], hasta);
    const extra =
      distanciaMetros(desde, { latitude: 18.048715, longitude: -94.401531 }) +
      distanciaMetros({ latitude: 18.047911, longitude: -94.40231 }, hasta);
    assert.ok(Math.abs(ruta.metros - (165.7 + extra)) < 0.01);
    assert.ok(ruta.metros >= distanciaMetros(desde, hasta));
  });

  it("al caminar se recorta; si alguno se aparta, hace falta otra", () => {
    const a = { latitude: 18.048, longitude: -94.402 };
    const esquina = { latitude: 18.049, longitude: -94.402 };
    const b = { latitude: 18.049, longitude: -94.401 };
    const ruta = { puntos: [a, esquina, b], metros: distanciaMetros(a, esquina) + distanciaMetros(esquina, b), segundos: 180, aproximada: false };
    const medio = { latitude: 18.0485, longitude: -94.402 };
    const cerca = { latitude: 18.049, longitude: -94.4015 };
    const recortada = ajustarRuta(ruta, medio, cerca);
    assert.ok(recortada);
    assert.deepEqual(recortada.puntos[0], medio);
    assert.deepEqual(recortada.puntos[recortada.puntos.length - 1], cerca);
    assert.ok(recortada.puntos.includes(esquina));
    assert.ok(Math.abs(recortada.metros - ruta.metros / 2) < 0.5);
    assert.ok(Math.abs(recortada.segundos - 90) < 1);
    assert.equal(ajustarRuta(ruta, { latitude: 18.0485, longitude: -94.4025 }, b), null);
  });

  it("una respuesta mala no es una ruta", () => {
    assert.equal(rutaDesdeRespuesta({ code: "NoRoute" }, desde, hasta), null);
    assert.equal(rutaDesdeRespuesta({ code: "Ok", routes: [] }, desde, hasta), null);
  });

  it("si el servicio falla queda la línea recta, avisando que es aproximada", async () => {
    const recta = rutaRecta(desde, hasta);
    assert.equal(recta.aproximada, true);
    assert.ok(Math.abs(recta.metros - distanciaMetros(desde, hasta)) < 1e-9);
    const falla = (() => Promise.reject(new Error("sin red"))) as unknown as typeof fetch;
    assert.deepEqual((await calcularRuta(desde, hasta, falla)).puntos, [desde, hasta]);
    const malo = (() => Promise.resolve({ ok: false, json: async () => ({}) })) as unknown as typeof fetch;
    assert.equal((await calcularRuta(desde, hasta, malo)).aproximada, true);
    let urlPedida = "";
    const bien = ((url: string) => {
      urlPedida = url;
      return Promise.resolve({ ok: true, json: async () => cuerpo });
    }) as unknown as typeof fetch;
    // La respuesta rodea por la calle el doble de lo que hay en realidad: no se usa
    let cuerpo: unknown = respuesta;
    assert.equal((await calcularRuta(desde, hasta, bien)).aproximada, true);
    cuerpo = { code: "Ok", routes: [{ distance: 125, duration: 96, geometry: { coordinates: [[desde.longitude, desde.latitude], [hasta.longitude, hasta.latitude]] } }] };
    const real = await calcularRuta(desde, hasta, bien);
    assert.equal(real.aproximada, false);
    // Solo viajan las dos coordenadas (longitud,latitud)
    assert.match(urlPedida, /-94\.4013879,18\.0483577;-94\.402,18\.0474\?/);
  });
});

describe("mapa del campus: rutas por los andadores", () => {
  const ida = (a: [number, number], b: [number, number]) => rutaCampus(aCoordenada(a), aCoordenada(b));

  it("la cuadrícula de la escuela va y vuelve sin moverse, y cae dentro del campus", () => {
    const [u, v] = aCuadricula(aCoordenada([52, 55.5]));
    assert.ok(Math.abs(u - 52) < 0.01 && Math.abs(v - 55.5) < 0.01);
    assert.ok(estaEnCampus(aCoordenada([52, 55.5]), 0));
  });

  it("sigue el andador central en vez de cortar por el pasto", () => {
    const ruta = ida([71, 40], [14, -30]);
    assert.ok(ruta && !ruta.aproximada);
    assert.ok(Math.abs(ruta.metros - 133) < 3, String(ruta.metros));
    assert.ok(ruta.puntos.some((p) => Math.hypot(aCuadricula(p)[0] - 14, aCuadricula(p)[1] - 43) < 0.1));
  });

  it("rodea el Edificio A aunque en línea recta quede cerca", () => {
    const ruta = ida([-24, 9], [-24, -24]);
    assert.ok(ruta && !ruta.aproximada && ruta.metros > 60);
  });

  it("sin nada en medio va directo, y lejos del campus la da el servicio de calles", () => {
    assert.ok(ida([-45, 29], [-43, 27])!.metros < 5);
    assert.equal(ida([400, 400], [13, 0]), null);
  });
});

describe("mapa del campus: reglas de ubicaciones y encuentros", () => {
  const encuentro = (estado: Encuentro["estado"], actualizadoEn = 1): Encuentro => ({
    id: estado + actualizadoEn, compradorId: "comprador", vendedorId: "vendedor", productId: "p", productName: "Libro",
    punto: CAMPUS_CENTRO, estado, creadoEn: 0, actualizadoEn,
  });

  it("en el mapa solo cuenta lo que se entrega en persona y queda disponible", () => {
    assert.ok(seEntregaEnCampus({ category: "comida", availableQuantity: 1 }));
    assert.ok(!seEntregaEnCampus({ category: "servicio", availableQuantity: 1 }));
    assert.ok(!seEntregaEnCampus({ category: "venta", availableQuantity: 0 }));
  });

  it("varios productos pedidos caben en un texto", () => {
    const linea = (nombre: string, cantidad = 1) => ({ nombre, cantidad });
    assert.equal(nombrePedido([linea("Libro")]), "Libro");
    assert.equal(nombrePedido([linea("Libro"), linea("Calculadora", 2)]), "Libro, 2 Calculadora");
    assert.equal(nombrePedido([linea("L".repeat(40)), linea("Calculadora"), linea("Servicio a domicilio")]), `${"L".repeat(40)} y 2 más`);
  });

  it("sin documento no hay nada activado; visible exige haber consentido", () => {
    assert.deepEqual(mapConfigMapa(undefined), { consentimiento: false, visible: false });
    assert.deepEqual(mapConfigMapa({ consentimiento: true, visible: true }), { consentimiento: true, visible: true });
    assert.deepEqual(mapConfigMapa({ consentimiento: false, visible: true }), { consentimiento: false, visible: false });
  });

  it("solo se leen posiciones bien formadas y dentro del campus; las viejas no cuentan", () => {
    const buena = mapUbicacion("u", { lat: 18.048, lng: -94.4013, precision: 7, actualizadaEn: 1000 });
    assert.ok(buena);
    assert.equal(mapUbicacion("u", { lat: 19.4, lng: -99.1, precision: 7 }), null);
    assert.equal(mapUbicacion("u", { lat: "x", lng: 1 }), null);
    assert.equal(mapUbicacion("u", undefined), null);
    assert.ok(ubicacionVigente(buena, 1000 + 90_000));
    assert.ok(!ubicacionVigente(buena, 1000 + 101_000));
  });

  it("en el mapa nada sale hasta que su dueño lo elige", () => {
    const base = { category: "comida", availableQuantity: 3 };
    const a = { ...base, id: "a", options: [] };
    const b = { ...base, id: "b", options: [{ id: "1" }, { id: "2" }] };
    type Productos = Parameters<typeof productosEnMapa>[0];
    const productos = [a, b] as unknown as Productos;
    const nada = { mostradas: [], opcionesOcultas: [] };
    const ver = (lista: Productos, eleccion: typeof nada) =>
      productosEnMapa(lista, ocultosSegun(lista, eleccion)).map((p) => [p.id, p.options.length]);
    assert.deepEqual(ver(productos, nada), []);

    const soloB = elegirMostrar(productos, nada, ["a", "b/1"]);
    assert.deepEqual(ver(productos, soloB), [["b", 1]]);
    const conNueva = [...productos, { ...a, id: "c" }] as Productos;
    assert.deepEqual(ver(conNueva, soloB), [["b", 1]], "lo nuevo empieza apagado");

    const sinB = [a] as unknown as Productos;
    const luego = elegirMostrar(sinB, soloB, []);
    assert.deepEqual(luego.mostradas, ["b", "a"], "lo agotado conserva su elección");
  });

  it("en el mapa no sale lo que su dueño ocultó", () => {
    const base = { category: "comida", availableQuantity: 3 };
    const productos = [
      { ...base, id: "a", options: [] },
      { ...base, id: "b", options: [{ id: "1" }, { id: "2" }] },
    ] as unknown as Parameters<typeof productosEnMapa>[0];
    const ver = (ocultos: string[]) => productosEnMapa(productos, ocultos).map((p) => [p.id, p.options.length]);
    assert.deepEqual(ver([]), [["a", 0], ["b", 2]]);
    assert.deepEqual(ver(["a", "b/1"]), [["b", 1]]);
    assert.deepEqual(ver(["b/1", "b/2"]), [["a", 0]], "sin opciones visibles no sale");
  });

  it("quién puede mover un encuentro y hacia dónde", () => {
    assert.ok(transicionPermitida(encuentro("pendiente"), "aceptado", "vendedor"));
    assert.ok(transicionPermitida(encuentro("pendiente"), "rechazado", "vendedor"));
    assert.ok(!transicionPermitida(encuentro("pendiente"), "aceptado", "comprador"), "el comprador no se acepta solo");
    assert.ok(transicionPermitida(encuentro("pendiente"), "cancelado", "comprador"));
    assert.ok(!transicionPermitida(encuentro("pendiente"), "cancelado", "vendedor"));
    assert.ok(!transicionPermitida(encuentro("pendiente"), "finalizado", "vendedor"));
    for (const quien of ["comprador", "vendedor"]) {
      assert.ok(transicionPermitida(encuentro("aceptado"), "cancelado", quien));
      assert.ok(transicionPermitida(encuentro("aceptado"), "finalizado", quien));
    }
    assert.ok(!transicionPermitida(encuentro("aceptado"), "cancelado", "intruso"));
    assert.ok(!transicionPermitida(encuentro("rechazado"), "aceptado", "vendedor"), "lo rechazado es final");
    assert.ok(!transicionPermitida(encuentro("finalizado"), "cancelado", "comprador"));
  });

  it("el mapa muestra el encuentro en marcha y, si no hay, el pendiente más reciente", () => {
    const primero = (...lista: Parameters<typeof encuentrosVigentes>[0]) => encuentrosVigentes(lista, "vendedor")[0];
    assert.equal(primero(encuentro("cancelado"), encuentro("finalizado", 2)), undefined);
    assert.equal(primero(encuentro("pendiente", 1), encuentro("pendiente", 5)).actualizadoEn, 5);
    assert.equal(primero(encuentro("pendiente", 9), encuentro("aceptado", 2)).estado, "aceptado");
    // Uno por persona: varios interesados a la vez
    const varios = [encuentro("pendiente", 1), encuentro("aceptado", 2), { ...encuentro("pendiente", 3), compradorId: "otro" }];
    assert.deepEqual(encuentrosVigentes(varios, "vendedor").map((e) => e.compradorId), ["comprador", "otro"]);
    assert.equal(otraPersona(encuentro("aceptado"), "comprador"), "vendedor");
    assert.equal(otraPersona(encuentro("aceptado"), "vendedor"), "comprador");
  });

  it("el vendedor ve la ruta de una o varias entregas y puede quitarlas", () => {
    const una = { elegidas: ["a"], enPanel: "a" };
    const dos = tocarEntrega(una, "b");
    assert.deepEqual(dos, { elegidas: ["a", "b"], enPanel: "b" });
    assert.deepEqual(tocarEntrega(dos, "a"), { elegidas: ["a", "b"], enPanel: "a" });
    assert.deepEqual(tocarEntrega(dos, "b"), { elegidas: ["a"], enPanel: "a" });
    // La única que queda no se quita
    assert.deepEqual(tocarEntrega(una, "a"), una);
  });

  it("un encuentro mal formado se descarta", () => {
    assert.equal(mapEncuentro("x", { estado: "pendiente" }), null);
    assert.ok(mapEncuentro("x", {
      compradorId: "a", vendedorId: "b", productId: "p", productName: "Libro", estado: "pendiente",
      punto: { lat: 18.048, lng: -94.4 },
    }));
  });

  it("publica al moverse, no más seguido que el mínimo, y renueva aunque no se mueva", () => {
    const aqui = CAMPUS_CENTRO;
    const lejos = { latitude: aqui.latitude + 0.0005, longitude: aqui.longitude };
    const ultima = { coordenada: aqui, momento: 0 };
    assert.ok(debePublicar(null, aqui, 0, CRITERIO_VISIBLE));
    assert.ok(!debePublicar(ultima, lejos, 3_000, CRITERIO_VISIBLE), "muy pronto");
    assert.ok(debePublicar(ultima, lejos, 11_000, CRITERIO_VISIBLE), "se movió");
    assert.ok(!debePublicar(ultima, aqui, 20_000, CRITERIO_VISIBLE), "quieta y sin vencer");
    assert.ok(debePublicar(ultima, aqui, 46_000, CRITERIO_VISIBLE), "renovar");
    assert.ok(debePublicar(ultima, lejos, 5_000, CRITERIO_ENCUENTRO), "en un encuentro es más frecuente");
  });

  it("las notificaciones de encuentro tienen id fijo por persona y motivo", () => {
    const aviso = { type: "encuentro", productId: "p", productName: "Libro", encuentroId: "e1" } as const;
    assert.equal(notificationIdFor("ana", aviso), "encuentro_ana");
    assert.equal(notificationIdFor("ana", { ...aviso, type: "encuentroAceptado" }), "encuentroAceptado_ana");
  });
});

describe("notificaciones sin repetir", () => {
  const ahora = 10_000_000;
  const aviso = (over: Partial<AppNotification> = {}): AppNotification => ({
    id: "mensaje_b",
    type: "mensaje",
    actorId: "b",
    actorName: "Beto",
    actorPhoto: null,
    actorOrb: null,
    chatId: "a_b",
    read: false,
    createdAt: ahora - 1000,
    ...over,
  });

  it("anuncia una llegada una sola vez, y otra vez solo si se renueva", () => {
    const vistas = new Map<string, number>();
    assert.equal(llegadasNuevas(vistas, [aviso()], ahora).length, 1);
    assert.equal(llegadasNuevas(vistas, [aviso()], ahora).length, 0);
    assert.equal(llegadasNuevas(vistas, [aviso({ createdAt: ahora })], ahora).length, 1);
  });

  it("no anuncia lo leído ni lo antiguo", () => {
    assert.equal(llegadasNuevas(new Map(), [aviso({ read: true })], ahora).length, 0);
    assert.equal(llegadasNuevas(new Map(), [aviso({ createdAt: 0 })], ahora).length, 0);
  });

  it("la misma notificación renovada es otro anuncio", () => {
    assert.notEqual(claveAnuncio(aviso()), claveAnuncio(aviso({ createdAt: ahora })));
  });

  it("abre la push tocada y descarta datos ajenos", () => {
    const n = notificacionDesdePush({ id: "resena_b_p1", tipo: "resena", actorId: "b", productId: "p1" });
    assert.ok(n);
    assert.deepEqual(notificationTarget(n), { screen: "product", id: "p1" });
    assert.equal(notificacionDesdePush({ tipo: "oferta", id: "x", actorId: "b" }), null);
    assert.equal(notificacionDesdePush(undefined), null);
  });
});

describe("vencimiento de Premium", () => {
  it("días, horas y minutos; los minutos redondean hacia arriba y nunca baja de 0", () => {
    const ahora = 1_000_000;
    const min = 60_000;
    assert.deepEqual(tiempoRestante(ahora + (2 * 1440 + 3 * 60 + 15) * min, ahora), { dias: 2, horas: 3, minutos: 15 });
    assert.deepEqual(tiempoRestante(ahora + 30_000, ahora), { dias: 0, horas: 0, minutos: 1 });
    assert.deepEqual(tiempoRestante(ahora + 1440 * min, ahora), { dias: 1, horas: 0, minutos: 0 });
    assert.deepEqual(tiempoRestante(ahora - min, ahora), { dias: 0, horas: 0, minutos: 0 });
  });
});
