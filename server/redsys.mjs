// Redsys redirect payments (HMAC_SHA256_V1). Pure functions: no env access.
// Signature = base64(HMAC-SHA256(orderKey, Ds_MerchantParameters)),
// orderKey = 3DES-CBC(secret, order zero-padded to 8 bytes, IV = 0).
import { createCipheriv, createHmac, timingSafeEqual } from "node:crypto";

export const SIGNATURE_VERSION = "HMAC_SHA256_V1";
export const REDSYS_URL = {
  test: "https://sis-t.redsys.es:25443/sis/realizarPago",
  live: "https://sis.redsys.es/sis/realizarPago",
};

/** Ds_Order: 4 digits + the 6-character booking code (BN-XXXXXX → 1234XXXXXX). New digits each attempt. */
export function orderFor(requestId, now = Date.now()) {
  return String(now % 10_000).padStart(4, "0") + requestId.replace(/^BN-/, "");
}
export function requestIdFor(order) {
  return `BN-${String(order).slice(4).toUpperCase()}`;
}
export const isValidOrder = (o) => /^[0-9]{4}[0-9A-Za-z]{0,8}$/.test(o);

const std64 = (v) => v.replace(/-/g, "+").replace(/_/g, "/");
const encode = (params) => Buffer.from(JSON.stringify(params), "utf8").toString("base64");
const decode = (s) => JSON.parse(Buffer.from(std64(s), "base64").toString("utf8"));

function orderKey(secretKey, order) {
  const data = Buffer.alloc(Math.ceil(Buffer.byteLength(order) / 8) * 8);
  data.write(order, "utf8");
  const cipher = createCipheriv("des-ede3-cbc", Buffer.from(secretKey, "base64"), Buffer.alloc(8));
  cipher.setAutoPadding(false);
  return Buffer.concat([cipher.update(data), cipher.final()]);
}
export const sign = (secretKey, order, encoded) => createHmac("sha256", orderKey(secretKey, order)).update(encoded).digest("base64");

function field(params, name) {
  const want = name.toLowerCase();
  for (const [k, v] of Object.entries(params)) if (k.toLowerCase() === want) return v == null ? undefined : String(v);
  return undefined;
}

/** The fields of the form the browser posts to Redsys. */
export function paymentForm(creds, { order, amountCents, description, holder, notificationUrl, okUrl, koUrl }) {
  if (!isValidOrder(order)) throw new Error(`invalid Redsys order ${order}`);
  const params = {
    DS_MERCHANT_AMOUNT: String(amountCents),
    DS_MERCHANT_ORDER: order,
    DS_MERCHANT_MERCHANTCODE: creds.merchantCode,
    DS_MERCHANT_CURRENCY: "978",
    DS_MERCHANT_TRANSACTIONTYPE: "0",
    DS_MERCHANT_TERMINAL: creds.terminal,
    DS_MERCHANT_MERCHANTURL: notificationUrl,
    DS_MERCHANT_URLOK: okUrl,
    DS_MERCHANT_URLKO: koUrl,
    DS_MERCHANT_CONSUMERLANGUAGE: "001",
    DS_MERCHANT_PRODUCTDESCRIPTION: description.slice(0, 125),
    DS_MERCHANT_MERCHANTNAME: "Binatna",
  };
  if (holder) params.DS_MERCHANT_TITULAR = holder.slice(0, 60);
  const encoded = encode(params);
  return { Ds_SignatureVersion: SIGNATURE_VERSION, Ds_MerchantParameters: encoded, Ds_Signature: sign(creds.secretKey, order, encoded) };
}

/** Verifies a signed Redsys message; null when the signature is wrong. 0000–0099 = authorised. */
export function verifyMessage(secretKey, { Ds_MerchantParameters, Ds_Signature }) {
  if (!Ds_MerchantParameters || !Ds_Signature) return null;
  let params;
  try { params = decode(Ds_MerchantParameters); } catch { return null; }
  const order = field(params, "Ds_Order");
  if (!order || !isValidOrder(order)) return null;
  let expected, got;
  try {
    expected = Buffer.from(sign(secretKey, order, Ds_MerchantParameters), "base64");
    got = Buffer.from(std64(Ds_Signature), "base64");
  } catch { return null; }
  if (expected.length !== got.length || !expected.length || !timingSafeEqual(expected, got)) return null;
  const amount = Number(field(params, "Ds_Amount"));
  const rawResponse = field(params, "Ds_Response");
  const response = Number(rawResponse);
  return {
    order,
    amountCents: Number.isInteger(amount) ? amount : null,
    authorized: rawResponse !== undefined && Number.isInteger(response) && response >= 0 && response <= 99,
    response: rawResponse ?? null,
  };
}

/** For tests and the fake gateway: a signed notification as Redsys would send it. */
export function signedNotification(secretKey, { order, amountCents, response = "0000" }) {
  const encoded = Buffer.from(JSON.stringify({ Ds_Order: order, Ds_Amount: String(amountCents), Ds_Currency: "978", Ds_Response: response }), "utf8").toString("base64url");
  return { Ds_SignatureVersion: SIGNATURE_VERSION, Ds_MerchantParameters: encoded, Ds_Signature: sign(secretKey, order, encoded).replace(/\+/g, "-").replace(/\//g, "_") };
}
