// Pruebas de la lógica que decide y arma las push (functions/mensajePush.js), sin Firebase.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { SILENCIO_MS, debeEnviarPush, mensajesPush, tokensMuertos } from "../functions/mensajePush.js";

const aviso = (over = {}) => ({ tipo: "seguidor", actorId: "b", actorNombre: "Beto", leida: false, creadoEn: 1000, ...over });

describe("push", () => {
  it("manda una notificación nueva", () => {
    assert.equal(debeEnviarPush(null, aviso()), true);
  });

  it("no manda al borrar, al marcar como leída, favoritos ni tipos desconocidos", () => {
    assert.equal(debeEnviarPush(aviso(), null), false);
    assert.equal(debeEnviarPush(aviso(), aviso({ leida: true })), false);
    assert.equal(debeEnviarPush(null, aviso({ tipo: "favorito" })), false);
    assert.equal(debeEnviarPush(null, aviso({ tipo: "oferta" })), false);
  });

  it("no repite la misma acción en poco tiempo, pero cada mensaje sí suena", () => {
    assert.equal(debeEnviarPush(aviso(), aviso({ creadoEn: 2000 })), false);
    assert.equal(debeEnviarPush(aviso(), aviso({ creadoEn: 1000 + SILENCIO_MS })), true);
    assert.equal(debeEnviarPush(aviso({ tipo: "mensaje" }), aviso({ tipo: "mensaje", creadoEn: 2000 })), true);
  });

  it("arma un mensaje por teléfono con lo necesario para abrirlo", () => {
    const [mensaje, otro] = mensajesPush("mensaje_b", aviso({ tipo: "mensaje", texto: "Hola", chatId: "a_b" }), ["t1", "t2"]);
    assert.equal(mensaje.title, "Beto");
    assert.equal(mensaje.body, "Hola");
    assert.equal(otro.to, "t2");
    assert.deepEqual(mensaje.data, { id: "mensaje_b", tipo: "mensaje", actorId: "b", chatId: "a_b" });
  });

  it("reconoce los teléfonos que ya no existen", () => {
    const tickets = [{ status: "ok" }, { status: "error", details: { error: "DeviceNotRegistered" } }];
    assert.deepEqual(tokensMuertos(["t1", "t2"], tickets), ["t2"]);
  });
});
