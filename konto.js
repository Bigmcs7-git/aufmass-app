// Anmeldung mit dem Nullura-Konto (ohne Bildschirm, auch in node prüfbar).
// Der PC (Nullura → „Handy verbinden“) schreibt eine Zugangsdatei. Darin ist ein Geräteschlüssel, verschlüsselt mit dem
// Passwort des Kontos. Nur mit dem richtigen Passwort kommt die App an den Schlüssel; mit ihm unterschreibt sie jeden
// Export. Der PC nimmt nur Aufmaße an, deren Unterschrift zu einem freigegebenen Konto und Gerät passt.
// Verfahren (gleich am PC, Python-Standardbibliothek):
//   dk = PBKDF2-SHA256(Passwort in NFC, salz, runden, 64 Bytes); geraeteschluessel = verpackt XOR dk[0:32];
//   pruefung = dk[32:48] (falsches Passwort erkennen); sig = HMAC-SHA256(geraeteschluessel, kanon(datei ohne unterschrift)).
//   kanon = JSON mit sortierten Schlüsseln, ohne Leerzeichen, Umlaute unverändert
//   (Python: json.dumps(d, sort_keys=True, separators=(",", ":"), ensure_ascii=False)).
const sub = globalThis.crypto.subtle;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const bytes = h => Uint8Array.from(h.match(/../g) || [], x => parseInt(x, 16));
const HEX = n => v => typeof v === 'string' && v.length === 2 * n && /^[0-9a-f]+$/.test(v);

export function kanon(v) {
  if (Array.isArray(v)) return `[${v.map(kanon).join(',')}]`;
  if (v && typeof v === 'object')
    return `{${Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${kanon(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

/** Zugangsdatei vom PC prüfen. null = in Ordnung, sonst Fehlertext. */
export function pruefeZugang(z) {
  if (!z || z.format !== 'nullura-zugang') return 'Keine Zugangsdatei von Nullura.';
  if (z.version !== 1) return `Version ${z.version} wird nicht unterstützt.`;
  if (typeof z.konto !== 'string' || !z.konto || typeof z.bereich !== 'string' || !z.bereich) return 'Konto fehlt.';
  if (!HEX(16)(z.geraet) || !HEX(16)(z.salz) || !HEX(32)(z.verpackt) || !HEX(16)(z.pruefung)) return 'Schlüssel ungültig.';
  if (!Number.isInteger(z.runden) || z.runden < 100000) return 'Schlüssel ungültig.';
  if (z.bis != null && !/^\d{4}-\d\d-\d\d$/.test(z.bis)) return 'Ablaufdatum ungültig.';
  return null;
}

/** Passwort prüfen: Geräteschlüssel (32 Bytes) bei richtigem Passwort, sonst null. */
export async function entpacken(z, passwort) {
  const pw = await sub.importKey('raw', new TextEncoder().encode(passwort.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const dk = new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(z.salz), iterations: z.runden }, pw, 512));
  const soll = bytes(z.pruefung);
  let anders = 0;
  for (let i = 0; i < 16; i++) anders |= dk[32 + i] ^ soll[i];
  if (anders) return null;
  return bytes(z.verpackt).map((b, i) => b ^ dk[i]);
}

/** Geräteschlüssel als Unterschriftsschlüssel (nicht auslesbar, darf in IndexedDB liegen). */
export const signierSchluessel = roh => sub.importKey('raw', roh, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);

/** Export-Datei unterschreiben: hängt `unterschrift` {konto, bereich, geraet, sig} an (alles andere bleibt, wie es ist). */
export async function unterschreiben(d, zugang, schluessel) {
  const { unterschrift, ...ohne } = d;
  const sig = await sub.sign('HMAC', schluessel, new TextEncoder().encode(kanon(ohne)));
  return { ...ohne, unterschrift: { konto: zugang.konto, bereich: zugang.bereich, geraet: zugang.geraet, sig: hex(sig) } };
}

/** Für Tests und die PC-Gegenprobe: Zugangsdatei so bauen, wie der PC es tut. */
export async function zugangBauen({ konto, bereich, passwort, geraet, salz, schluessel, runden = 600000, bis }) {
  const pw = await sub.importKey('raw', new TextEncoder().encode(passwort.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  const dk = new Uint8Array(await sub.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(salz), iterations: runden }, pw, 512));
  return { format: 'nullura-zugang', version: 1, konto, bereich, geraet, salz, runden,
           verpackt: hex(bytes(schluessel).map((b, i) => b ^ dk[i])), pruefung: hex(dk.slice(32, 48)), ...(bis ? { bis } : {}) };
}

export const abgelaufen = (z, heute = new Date()) => !!z.bis && heute.toLocaleDateString('sv-SE') > z.bis; // sv-SE = JJJJ-MM-TT, Ortszeit
