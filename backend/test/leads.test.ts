import assert from "node:assert/strict";
import { test } from "node:test";
import request from "supertest";
import { isClosed } from "../src/utils/leadStatus.ts";
import { binByHex, hexCenter, hexKey } from "../src/utils/hexGrid.ts";
import { buildModelInput, hasUnknownDns, toScore, type CompanyModelRow } from "../src/utils/leadScore.ts";
import { app } from "./setup.ts";

// Tests de ESCANEO, LEADS y MAPA. No necesitan base de datos:
// comprueban que sin sesión no se entra y que los datos para el modelo salen bien preparados.

test("las rutas nuevas sin sesión responden 401", async () => {
  try {
    const routes: Array<["get" | "post" | "patch", string]> = [
      ["get", "/api/scan/gruporivas.es"],
      ["get", "/api/scan/gruporivas.es/prediction"],
      ["get", "/api/leads"],
      ["post", "/api/leads"],
      ["patch", "/api/leads/1/status"],
      ["post", "/api/leads/1/claim"],
      ["get", "/api/map/heat"],
      ["get", "/api/map/leads"],
    ];
    for (const [method, url] of routes) {
      const response = await request(app)[method](url);
      assert.equal(response.status, 401, `${method.toUpperCase()} ${url}`);
    }
  } catch (error) {
    console.error("Error en el test de rutas sin sesión:", (error as Error).message);
    throw error;
  }
});

// Una empresa de ejemplo, como llega de la tabla empresas
const row: CompanyModelRow = {
  ccaa: "Comunitat Valenciana",
  sector: "Resto de servicios",
  sector_nis2: false,
  proveedor_correo: "M365",
  proveedor_seguridad_detectado: "Ninguno",
  mx_microsoft_detectado: true,
  spf_microsoft_detectado: true,
  autodiscover_microsoft: true,
  spf_policy: "-all",
  dmarc_policy: "none",
  num_empleados: 250,
  facturacion_eur: "32958000.0",
  facturacion_por_empleado: "131832.0",
  num_registros_mx: 1,
  tasa_adopcion_cloud_sector: 0.5711,
  tasa_incidentes_sector: 0.2321,
  tasa_backup_sector: 0.9349,
  tasa_formacion_ciber_sector: 0.3652,
  tasa_aumento_inversion_ciber_sector: 0.325,
  tasa_incidentes_region: 0.1394,
  num_registros_mx_faltante: false,
  tasa_adopcion_cloud_sector_faltante: false,
  tasa_incidentes_sector_faltante: true,
  tasa_backup_sector_faltante: false,
  tasa_formacion_ciber_sector_faltante: false,
  tasa_aumento_inversion_ciber_sector_faltante: false,
  tiene_backup: true,
  formacion_ciber: false,
  y_email_security: 76.25,
  y_backup: 20,
  y_awareness: 90.87,
  y_dmarc: 75,
};

test("los datos para el modelo llevan exactamente 26 campos, con sí/no como texto y faltantes como 0/1", () => {
  try {
    const input = buildModelInput(row);

    assert.equal(Object.keys(input).length, 26);
    assert.equal(input.mx_microsoft_detectado, "True");
    assert.equal(input.sector_nis2, "False");
    assert.equal(input.tasa_incidentes_sector_faltante, 1);
    assert.equal(input.num_registros_mx_faltante, 0);
    assert.equal(input.facturacion_eur, 32958000);
    // Nunca se envían datos que identifiquen a la empresa ni sus puntuaciones
    assert.ok(!("dominio" in input) && !("y_email_security" in input));
  } catch (error) {
    console.error("Error en el test de los datos del modelo:", (error as Error).message);
    throw error;
  }
});

test("la puntuación se redondea y se queda entre 0 y 100", () => {
  try {
    assert.equal(toScore(-0.11), 0);
    assert.equal(toScore(46.78), 47);
    assert.equal(toScore(100.3), 100);
  } catch (error) {
    console.error("Error en el test de la puntuación:", (error as Error).message);
    throw error;
  }
});

test("una empresa con el DNS desconocido no se manda al modelo", () => {
  try {
    assert.equal(hasUnknownDns(row), false);
    assert.equal(hasUnknownDns({ ...row, mx_microsoft_detectado: null }), true);
    assert.equal(hasUnknownDns({ ...row, dmarc_policy: "desconocido" }), true);
  } catch (error) {
    console.error("Error en el test del DNS desconocido:", (error as Error).message);
    throw error;
  }
});

test("los puntos cercanos caen en el mismo hexágono y los lejanos en otro", () => {
  try {
    const barcelona = hexKey(41.3874, 2.1686);
    assert.equal(hexKey(41.39, 2.17), barcelona);
    assert.notEqual(hexKey(40.4168, -3.7038), barcelona);

    // El centro de un hexágono cae dentro de ese mismo hexágono
    const center = hexCenter(barcelona);
    assert.equal(hexKey(center.lat, center.lon), barcelona);

    const zones = binByHex([
      { lat: 41.3874, lon: 2.1686 },
      { lat: 41.39, lon: 2.17 },
      { lat: 40.4168, lon: -3.7038 },
    ]);
    assert.equal(zones.length, 2);
    assert.equal(zones[0]?.total, 2);
  } catch (error) {
    console.error("Error en el test de los hexágonos:", (error as Error).message);
    throw error;
  }
});

test("vendido y descartado cierran el lead; pendiente y contactado no", () => {
  try {
    assert.equal(isClosed("vendido"), true);
    assert.equal(isClosed("descartado"), true);
    assert.equal(isClosed("pendiente"), false);
    assert.equal(isClosed("contactado"), false);
  } catch (error) {
    console.error("Error en el test de los estados:", (error as Error).message);
    throw error;
  }
});
