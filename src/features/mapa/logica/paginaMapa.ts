import { ORBES } from "@/constants/orbes";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { getInitials } from "@/utils/texto";
import { LIMITES_VISTA } from "./campus";
import { CODIGO_MAQUETA } from "./capaMaqueta";
import type { Coordenada } from "./geometria";
import { estiloCampus, FONDO_MAPA } from "../estiloCampus";
import { MAQUETA } from "./maqueta";
import type { PersonaMapa, PropsVistaMapa } from "./tiposVista";

export { FONDO_MAPA };

/** Lo que la página del mapa le avisa a la app */
export type MensajeMapa =
  | { tipo: "listo" }
  | { tipo: "error" }
  | { tipo: "persona"; uid: string }
  | { tipo: "mapa" };

type LngLat = [number, number];

export function lngLat(c: Coordenada): LngLat {
  return [c.longitude, c.latitude];
}

/** Lado de la foto: el mismo para todos, chico para que quepan muchos */
const LADO_AVATAR = 32;

function marcadorDe(persona: PersonaMapa, tipo: "persona" | "yo", elegida = false) {
  return {
    id: `${tipo}-${persona.uid}`,
    tipo,
    uid: persona.uid,
    lngLat: lngLat(persona.coordenada),
    nombre: persona.nombre,
    foto: optimizedImageUrl(persona.foto, LADO_AVATAR * 3),
    iniciales: getInitials(persona.nombre),
    orbe: persona.orbe === null ? null : (ORBES[persona.orbe] ?? ORBES[0]),
    elegida,
  };
}

/** Todo lo que se dibuja, listo para mandarlo a la página */
export function estadoDePagina({
  personas,
  yo,
  seleccionada,
  rutas,
  zona,
  margenSuperior,
  isDark,
}: Pick<PropsVistaMapa, "personas" | "yo" | "seleccionada" | "rutas" | "zona" | "margenSuperior" | "isDark">) {
  return {
    oscuro: isDark,
    arriba: margenSuperior,
    zona: zona ? lngLat(zona) : null,
    rutas: rutas.map((r) => ({ uid: r.uid, puntos: r.puntos.map(lngLat), marcada: r.marcada })),
    marcadores: [
      ...personas.map((p) => marcadorDe(p, "persona", p.uid === seleccionada)),
      ...(yo ? [marcadorDe(yo, "yo")] : []),
    ],
  };
}

const ZOOM_CAMPUS = 18.15;
/** Para recorrerla de cerca, sin verlo todo como un plano */
const ZOOM_MINIMO = 17.5;
const ZOOM_MAXIMO = 19.8;
/** Inclinación con la que se ve la maqueta */
const INCLINACION = 55;

const CONFIG = {
  /** El centro de la escuela, algo al poniente para que no lo tape la tarjeta de abajo */
  centro: [-94.40148, 18.04772],
  lado: LADO_AVATAR,
  zoomCampus: ZOOM_CAMPUS,
  zoomMaximo: ZOOM_MAXIMO,
  zoomMinimo: ZOOM_MINIMO,
  campus: { claro: estiloCampus("claro"), oscuro: estiloCampus("oscuro") },
  /** Zona de prueba: unos 200 m a los lados y más a lo alto, para que quepan los dos sobre la tarjeta */
  zoomZona: 16.6,
  zonaLng: 0.0018,
  zonaLat: 0.004,
  /** Zoom al centrar en una persona o en mí: unos 70 m de ancho */
  zoomCerca: 18.8,
  maqueta: MAQUETA,
  inclinacion: INCLINACION,
  /** Aquí el límite es de lo que se ve, no del centro */
  limites: [
    [LIMITES_VISTA.oeste, LIMITES_VISTA.sur],
    [LIMITES_VISTA.este, LIMITES_VISTA.norte],
  ],
};

/**
 * La página con el mapa (MapLibre, gratis y sin clave). El campus es una maqueta en 3D
 * (`maqueta.ts` y `capaMaqueta.ts`); la zona de prueba usa los estilos de OpenFreeMap (datos de OpenStreetMap).
 * Recibe datos por `actualizar(estado)` y avisa con `MensajeMapa`. Los textos de las
 * personas se ponen siempre con `textContent`: nunca se interpretan como HTML.
 */
export const PAGINA_MAPA = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.css" integrity="sha384-Nq6PQ+9vJPvw7U/VfDELyrWoGQMsy0gi6QShhaSrGzkpF5KkM40csg2leky+YMTd" crossorigin="anonymous">
<style>
  html, body, #mapa { margin: 0; width: 100%; height: 100%; overflow: hidden; background: transparent; }
  * { -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }
  .avatar { box-sizing: border-box; border-radius: 50%; border: 2.5px solid #fff; background: #fff; box-shadow: 0 3px 8px rgba(20,30,40,.3); }
  .elegida { border-color: #F59E0B; z-index: 3; }
  .yo { border-color: #1C77FF; z-index: 4; pointer-events: none; box-shadow: 0 0 0 6px rgba(28,119,255,.2), 0 3px 8px rgba(20,30,40,.3); }
  .persona { z-index: 2; }
  /* Varios en el mismo sitio: se ve uno con cuántos más hay */
  .oculto { visibility: hidden; }
  .avatar[data-mas]::after { content: attr(data-mas); position: absolute; right: -8px; top: -7px; min-width: 18px; height: 18px; padding: 0 3px; box-sizing: border-box; border-radius: 999px; border: 1.5px solid #fff; background: #1F2937; color: #fff; font: 700 10px/15px -apple-system, Roboto, sans-serif; text-align: center; }
  .girar { position: absolute; z-index: 10; left: calc(50% - 24.5px); top: calc(var(--arriba, 70px) - 62px); width: 49px; height: 49px; border: 0; border-radius: 50%; background: #fff; color: #1F2A37; font: 700 11px -apple-system, Roboto, sans-serif; box-shadow: 0 4px 12px rgba(20,30,20,.28); }
  .girar.activo { background: #1C77FF; color: #fff; }
  .oscuro .girar { background: #232B36; color: #E8EEF6; }
  .oscuro .girar.activo { background: #1C77FF; color: #fff; }
  .cara { position: relative; display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; border-radius: 50%; overflow: hidden; background: #E5E7EB; color: #101010; font-family: -apple-system, Roboto, sans-serif; font-weight: 600; }
  .cara img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  /* Los créditos van bajo los botones de arriba: abajo los taparían las tarjetas */
  .maplibregl-ctrl-top-left { top: var(--arriba, 0); left: 6px; opacity: .6; font-size: 10px; }
</style>
</head>
<body>
<div id="mapa"></div>
<script>
  function avisar(m) { if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
</script>
<script src="https://unpkg.com/maplibre-gl@5.6.0/dist/maplibre-gl.js" integrity="sha384-GfxBM9x46BaAFxtCq39Fxir8fNZ4VDnwgfi6Kzi5/F1tAFsm0amuuV8kd+Pxzuf/" crossorigin="anonymous" onerror="avisar({tipo:'error'})"></script>
<script>
(function () {
  var C = ${JSON.stringify(CONFIG)};
  ${CODIGO_MAQUETA}
  var ESTILO = { claro: 'https://tiles.openfreemap.org/styles/positron', oscuro: 'https://tiles.openfreemap.org/styles/dark' };
  var mapa = null, estado = null, oscuro = null, zona = null, marcadores = {}, espera = null, cuadro = 0, rutaEn = 0;
  // Lo mínimo que tarda un avatar en llegar a su nueva posición: algo más que un paso, para no detenerse
  var PASO_MS = 1100;

  // Quien pide menos movimiento ve las líneas quietas
  var quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function marcadorYo() {
    var m = estado.marcadores.find(function (m) { return m.tipo === 'yo'; });
    return m && marcadores[m.id];
  }

  // Junto a mí, un avatar queda pegado al mío y no encima: se calcula en la pantalla, a cualquier zoom
  var PEGADOS_PX = C.lado + 2;
  function separar() {
    var mio = marcadorYo();
    estado.rutas.forEach(function (r) {
      var suyo = marcadores['persona-' + r.uid];
      if (!mio || !suyo) return;
      var a = mio.marcador.getLngLat(), b = suyo.marcador.getLngLat();
      var pa = mapa.project(a), pb = mapa.project(b);
      var dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.hypot(dx, dy);
      // Bajo el margen de error del GPS ya están juntos: se van pegando entre los 10 y los 5 m
      var metros = a.distanceTo(b);
      var k = Math.min(1, Math.max(0, (metros - 5) / 5));
      var meta = r.marcada ? PEGADOS_PX + Math.max(0, d - PEGADOS_PX) * k : Math.max(d, PEGADOS_PX);
      var ux = d > 0.5 ? dx / d : 1, uy = d > 0.5 ? dy / d : 0;
      var empuje = Math.abs(meta - d) < 0.5 ? 0 : meta - d;
      suyo.marcador.setOffset([ux * empuje, uy * empuje]);
      suyo.cerca = r.marcada && metros < 10;
      var v = mapa.unproject([pa.x + ux * meta, pa.y + uy * meta]);
      suyo.visto = [v.lng, v.lat];
    });
    // Quien ya no tiene línea vuelve a su lugar exacto
    Object.keys(marcadores).forEach(function (id) {
      var m = marcadores[id];
      if (m.visto && !estado.rutas.some(function (r) { return 'persona-' + r.uid === id; })) {
        m.visto = null; m.cerca = false; m.marcador.setOffset([0, 0]);
      }
    });
  }

  function datosRuta() {
    var mio = marcadorYo();
    return {
      type: 'FeatureCollection',
      features: estado.rutas.map(function (r) {
        var suyo = marcadores['persona-' + r.uid];
        var puntos = r.puntos.slice();
        // Las dos puntas siguen a los avatares mientras se mueven
        if (mio) {
          var p = mio.marcador.getLngLat();
          if (suyo && suyo.cerca) puntos = [];
          puntos.unshift([p.lng, p.lat]);
        }
        if (suyo) {
          var q = suyo.marcador.getLngLat();
          puntos.push(suyo.cerca ? suyo.visto : [q.lng, q.lat]);
        }
        // Del destino hacia mí: así los guiones no se corren al avanzar
        return { type: 'Feature', properties: { marcada: r.marcada }, geometry: { type: 'LineString', coordinates: puntos.reverse() } };
      })
    };
  }

  // La zona de prueba está lejos del campus: ahí va el mapa base en vez de la maqueta
  function estilo() {
    var modo = oscuro ? 'oscuro' : 'claro';
    return estado.zona ? ESTILO[modo] : C.campus[modo];
  }

  // Se repite al cambiar entre claro y oscuro: cada estilo llega sin nuestras capas
  function ponerCapas() {
    if (mapa.getSource('ruta')) return;
    mapa.addSource('ruta', { type: 'geojson', tolerance: 0, data: datosRuta() });
    // La maqueta va debajo de la línea
    if (!estado.zona) mapa.addLayer(capaMaqueta(C.maqueta, oscuro));
    // Solo la línea: negra, delgada y a trazos (de noche, clara para que se vea)
    mapa.addLayer({ id: 'ruta-linea', type: 'line', source: 'ruta', layout: { 'line-join': 'round' }, paint: { 'line-color': oscuro ? '#F3F4F6' : '#111111', 'line-width': 2.6, 'line-dasharray': guion(0), 'line-dasharray-transition': { duration: 0 }, 'line-opacity': ['case', ['get', 'marcada'], 1, 0.45] } });
  }

  // Los trazos caminan de mí hacia la otra persona: es el mismo dibujo, corrido un poco cada vez
  var PASOS_GUION = 12;
  function guion(paso) {
    var trazo = 1.5, hueco = 1.5, f = (trazo + hueco) * (1 - (paso % PASOS_GUION) / PASOS_GUION);
    return f < hueco ? [0, f, trazo, hueco - f] : [f - hueco, hueco, trazo - (f - hueco), 0];
  }
  var pasoGuion = 0;
  function moverGuiones() {
    setInterval(function () {
      if (!mapa.getLayer('ruta-linea') || !estado.rutas.length || document.hidden) return;
      mapa.setPaintProperty('ruta-linea', 'line-dasharray', guion(++pasoGuion));
    }, 90);
  }

  // Una vuelta completa alrededor de lo que se está viendo; tocar el mapa la detiene
  var vuelta = 0;
  function ponerBotonGirar() {
    var boton = document.createElement('button');
    boton.className = 'girar';
    boton.textContent = '360°';
    boton.setAttribute('aria-label', 'Ver alrededor');
    document.body.appendChild(boton);
    function parar() { cancelAnimationFrame(vuelta); vuelta = 0; boton.classList.remove('activo'); }
    boton.addEventListener('click', function () {
      if (vuelta) return parar();
      var antes = null, girado = 0;
      boton.classList.add('activo');
      vuelta = requestAnimationFrame(function paso(ahora) {
        // Arranca y frena suave
        var ritmo = Math.max(0.15, Math.min(1, girado / 40, (360 - girado) / 40));
        var grados = antes === null ? 0 : Math.min(3, (ahora - antes) * 0.03) * ritmo;
        antes = ahora;
        girado += grados;
        mapa.setBearing(mapa.getBearing() + grados);
        if (girado < 360) vuelta = requestAnimationFrame(paso); else parar();
      });
    });
    mapa.getCanvas().addEventListener('touchstart', parar, { passive: true });
    mapa.getCanvas().addEventListener('mousedown', parar);
  }

  // Los vendedores que se taparían se juntan en uno; muy de cerca se abren en abanico.
  // Quien está elegido o viene en camino se ve siempre.
  function agrupar() {
    var grupos = [];
    var abanico = mapa.getZoom() > C.zoomMaximo - 1;
    estado.marcadores.forEach(function (m) {
      var suyo = marcadores[m.id];
      if (!suyo || m.tipo !== 'persona' || m.elegida || estado.rutas.some(function (r) { return r.uid === m.uid; })) return;
      var p = mapa.project(suyo.marcador.getLngLat());
      var grupo = grupos.find(function (g) { return Math.hypot(g.p.x - p.x, g.p.y - p.y) < C.lado; });
      if (grupo) grupo.otros.push(suyo); else grupos.push({ p: p, primero: suyo, otros: [] });
    });
    grupos.forEach(function (g) {
      var el = g.primero.marcador.getElement();
      if (g.otros.length && !abanico) el.setAttribute('data-mas', '+' + g.otros.length); else el.removeAttribute('data-mas');
      el.classList.remove('oculto');
      g.primero.marcador.setOffset([0, 0]);
      g.otros.forEach(function (m, i) {
        var suyo = m.marcador.getElement();
        suyo.removeAttribute('data-mas');
        suyo.classList.toggle('oculto', !abanico);
        // Anillos de seis, doce... alrededor del primero
        var anillo = 1, lugar = i;
        while (lugar >= anillo * 6) { lugar -= anillo * 6; anillo++; }
        var giro = lugar / (anillo * 6) * 2 * Math.PI;
        var radio = abanico ? anillo * (C.lado + 8) : 0;
        m.marcador.setOffset([Math.cos(giro) * radio, Math.sin(giro) * radio]);
      });
    });
  }

  function avatar(m) {
    var el = document.createElement('div');
    el.className = 'avatar ' + m.tipo + (m.elegida ? ' elegida' : '');
    el.style.width = el.style.height = (C.lado + 5) + 'px';
    el.setAttribute('aria-label', m.tipo === 'yo' ? 'Tu ubicación' : m.nombre);
    var cara = document.createElement('div');
    cara.className = 'cara';
    cara.style.fontSize = (C.lado * (m.orbe ? 0.4 : 0.36)) + 'px';
    var letra = document.createElement('span');
    letra.textContent = m.orbe ? m.iniciales.charAt(0) : m.iniciales;
    cara.appendChild(letra);
    if (m.orbe) {
      cara.style.color = m.orbe.texto;
      cara.style.background = 'radial-gradient(circle at 28% 22%, rgba(255,255,255,.28), transparent 46%), radial-gradient(circle at 54% 58%, ' + m.orbe.profundo + ', ' + m.orbe.medio + ' 42%, ' + m.orbe.claro + ' 88%)';
    }
    if (m.foto) {
      var img = document.createElement('img');
      img.onerror = function () { img.remove(); };
      img.src = m.foto;
      cara.appendChild(img);
    }
    el.appendChild(cara);
    if (m.tipo === 'persona') {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        // Un grupo se abre acercándose
        if (el.hasAttribute('data-mas')) mapa.easeTo({ center: marcadores[m.id].marcador.getLngLat(), zoom: mapa.getZoom() + 1.4, duration: 450 });
        else avisar({ tipo: 'persona', uid: m.uid });
      });
    }
    return el;
  }

  function soltar(uid) {
    var m = marcadores['persona-' + uid];
    if (!m) return;
    m.marcador.getElement().classList.remove('oculto');
    m.marcador.getElement().removeAttribute('data-mas');
    m.marcador.setOffset([0, 0]);
  }

  function ponerRuta() {
    var fuente = mapa.getSource('ruta');
    if (fuente) fuente.setData(datosRuta());
  }

  // Un solo bucle mueve todos los avatares, y solo mientras alguno avanza
  function animar(ahora) {
    var sigue = false;
    Object.keys(marcadores).forEach(function (id) {
      var m = marcadores[id];
      if (!m.hacia) return;
      var k = Math.min(1, Math.max(0, (ahora - m.inicio) / m.dura));
      m.marcador.setLngLat([m.desde[0] + (m.hacia[0] - m.desde[0]) * k, m.desde[1] + (m.hacia[1] - m.desde[1]) * k]);
      if (k < 1) sigue = true; else m.hacia = null;
    });
    agrupar();
    separar();
    if (estado.rutas.length && (!sigue || ahora - rutaEn > 60)) { rutaEn = ahora; ponerRuta(); }
    cuadro = sigue ? requestAnimationFrame(animar) : 0;
  }

  function mover(m, posicion) {
    if (m.hacia && m.hacia[0] === posicion[0] && m.hacia[1] === posicion[1]) return;
    var p = m.marcador.getLngLat();
    var lejos = Math.abs(p.lng - posicion[0]) + Math.abs(p.lat - posicion[1]);
    // Un salto grande (cambió de lugar, no caminó) no se anima
    if (lejos === 0 || lejos > 0.003) { m.hacia = null; m.marcador.setLngLat(posicion); return; }
    m.desde = [p.lng, p.lat];
    m.hacia = posicion;
    // Con el GPS real pasan varios segundos entre lecturas: se reparte el avance entre ellas
    var ahora = performance.now();
    m.dura = Math.min(3500, Math.max(PASO_MS, ahora - (m.inicio || ahora)));
    m.inicio = ahora;
    if (!cuadro) cuadro = requestAnimationFrame(animar);
  }

  function ponerMarcadores() {
    var vistos = {};
    function poner(id, posicion, firma, crear) {
      vistos[id] = true;
      var previo = marcadores[id];
      if (previo && previo.firma === firma) { mover(previo, posicion); return; }
      if (previo) previo.marcador.remove();
      marcadores[id] = { firma: firma, marcador: new maplibregl.Marker({ element: crear(), subpixelPositioning: true }).setLngLat(posicion).addTo(mapa) };
    }
    estado.marcadores.forEach(function (m) {
      var firma = JSON.stringify([m.nombre, m.foto, m.orbe, m.elegida]);
      poner(m.id, m.lngLat, firma, function () { return avatar(m); });
    });
    Object.keys(marcadores).forEach(function (id) {
      if (!vistos[id]) { marcadores[id].marcador.remove(); delete marcadores[id]; }
    });
  }

  // Se leen unos segundos y se pliegan en su botón
  function plegarCreditos() {
    var creditos = document.querySelector('.maplibregl-ctrl-attrib');
    if (creditos) { creditos.classList.remove('maplibregl-compact-show'); creditos.removeAttribute('open'); }
  }

  function crearMapa() {
    mapa = new maplibregl.Map({
      container: 'mapa',
      style: estilo(),
      center: C.centro, zoom: C.zoomCampus, minZoom: C.zoomMinimo, maxZoom: C.zoomMaximo, maxBounds: C.limites,
      // Inclinada y derecha con la cuadrícula de la escuela; se gira con dos dedos o con el botón 360
      pitch: estado.zona ? 0 : C.inclinacion, bearing: estado.zona ? 0 : C.maqueta.giro,
      maxPitch: 60,
      // Orillas suaves en los edificios
      canvasContextAttributes: { antialias: true },
      attributionControl: false
    });
    mapa.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: estado.zona ? '© OpenStreetMap' : 'Trazado sobre imágenes © Esri, Vantor' }), 'top-left');
    if (!estado.zona) ponerBotonGirar();
    mapa.on('style.load', ponerCapas);
    mapa.once('load', function () {
      clearTimeout(espera);
      if (!quieto) moverGuiones();
      avisar({ tipo: 'listo' });
      setTimeout(plegarCreditos, 5000);
    });
    mapa.on('move', function () {
      agrupar();
      separar();
      // La punta de la línea sigue al avatar pegado
      if (Object.keys(marcadores).some(function (id) { return marcadores[id].cerca; })) ponerRuta();
    });
    mapa.on('click', function () { avisar({ tipo: 'mapa' }); });
    espera = setTimeout(function () { avisar({ tipo: 'error' }); }, 20000);
  }

  // Cambia el mapa del campus a la zona de prueba
  function ponerZona() {
    var z = estado.zona;
    if (!z || (zona && zona[0] === z[0] && zona[1] === z[1])) return;
    zona = z;
    mapa.setMaxBounds(null);
    mapa.setMinZoom(C.zoomZona);
    mapa.jumpTo({ center: z, zoom: C.zoomZona + 0.6 });
    mapa.setMaxBounds([[z[0] - C.zonaLng, z[1] - C.zonaLat], [z[0] + C.zonaLng, z[1] + C.zonaLat]]);
  }

  window.actualizar = function (nuevo) {
    if (!window.maplibregl) return;
    estado = nuevo;
    var cambioTema = oscuro !== nuevo.oscuro;
    oscuro = nuevo.oscuro;
    try {
      if (!mapa) crearMapa();
      else if (cambioTema) mapa.setStyle(estilo(), { diff: false });
      document.documentElement.style.setProperty('--arriba', nuevo.arriba + 'px');
      document.body.classList.toggle('oscuro', oscuro);
      ponerZona();
      ponerMarcadores();
      estado.rutas.forEach(function (r) { soltar(r.uid); });
      agrupar();
      separar();
      if (!cambioTema) ponerRuta();
    } catch (e) { avisar({ tipo: 'error' }); }
  };
  window.centrarEn = function (c) { if (mapa) mapa.easeTo({ center: c, zoom: C.zoomCerca, duration: 450 }); };
  window.verCampus = function () { if (mapa) mapa.easeTo({ center: zona || C.centro, zoom: zona ? C.zoomZona : C.zoomCampus, bearing: zona ? 0 : C.maqueta.giro, pitch: zona ? 0 : C.inclinacion, duration: 450 }); };
  window.encuadrar = function (caja, margen) { if (mapa) mapa.fitBounds(caja, { padding: margen, bearing: mapa.getBearing(), maxZoom: C.zoomMaximo, duration: 600 }); };
})();
</script>
</body>
</html>`;
