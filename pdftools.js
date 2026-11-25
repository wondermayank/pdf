// PDF tools that work on finished PDF bytes: password protect / unlock, page numbers,
// watermark, crop and page size. Pure functions (bytes in, bytes out). Needs pdf-lib loaded first.
const PL = globalThis.PDFLib;
const {
  PDFDocument, PDFName, PDFString, PDFHexString, PDFDict, PDFArray, PDFRawStream, PDFStream,
  PDFNumber, PDFRef, StandardFonts, rgb, degrees,
} = PL;

// =============================================================== small crypto helpers
const subtle = globalThis.crypto.subtle;
const te = new TextEncoder();
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
const rand = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const eq = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const pwBytes = (s) => te.encode(String(s || '').normalize('NFC')).slice(0, 127);
const ZERO16 = new Uint8Array(16);

const sha = async (alg, d) => new Uint8Array(await subtle.digest(alg, d));
const aesKey = (raw) => subtle.importKey('raw', raw, 'AES-CBC', false, ['encrypt', 'decrypt']);

/** AES-CBC without padding (data length must be a multiple of 16). */
async function cbcEncNoPad(key, iv, data) {
  const k = await aesKey(key);
  return new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv }, k, data)).slice(0, data.length);
}
async function cbcDecNoPad(key, iv, data) {
  const k = await aesKey(key);
  const last = data.length ? data.slice(-16) : iv;
  // a valid padding block, so WebCrypto strips it and returns exactly `data` decrypted
  const pad = new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv: last }, k, new Uint8Array(0)));
  return new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv }, k, cat(data, pad)));
}
/** PDF AES object encryption: random IV + PKCS7 padded CBC. */
async function aesEncObj(key, data) {
  const iv = rand(16); const k = await aesKey(key);
  return cat(iv, new Uint8Array(await subtle.encrypt({ name: 'AES-CBC', iv }, k, data)));
}
async function aesDecObj(key, data) {
  if (data.length < 32 || (data.length - 16) % 16) return new Uint8Array(0);
  const k = await aesKey(key);
  return new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv: data.slice(0, 16) }, k, data.slice(16)));
}

/** Algorithm 2.B from ISO 32000-2 (revision 6 hash). Revision 5 is a plain SHA-256. */
async function hashR6(pw, salt, udata, r = 6) {
  let K = await sha('SHA-256', cat(pw, salt, udata));
  if (r < 6) return K;
  let i = 0, E = new Uint8Array(1);
  while (i < 64 || E[E.length - 1] > i - 32) {
    const unit = cat(pw, K, udata);
    const K1 = new Uint8Array(unit.length * 64);
    for (let j = 0; j < 64; j++) K1.set(unit, j * unit.length);
    E = await cbcEncNoPad(K.slice(0, 16), K.slice(16, 32), K1);
    let m = 0; for (let j = 0; j < 16; j++) m += E[j];
    m %= 3;
    K = await sha(m === 0 ? 'SHA-256' : m === 1 ? 'SHA-384' : 'SHA-512', E);
    i++;
  }
  return K.slice(0, 32);
}

// MD5 and RC4 only exist to open older protected files (WebCrypto has neither).
function md5(data) {
  const K = new Int32Array(64); for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) | 0;
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const len = data.length, n = ((len + 8) >>> 6) + 1;
  const buf = new Uint8Array(n * 64); buf.set(data); buf[len] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(n * 64 - 8, (len * 8) >>> 0, true); dv.setUint32(n * 64 - 4, Math.floor(len / 0x20000000), true);
  let a0 = 0x67452301, b0 = 0xefcdab89 | 0, c0 = 0x98badcfe | 0, d0 = 0x10325476;
  const M = new Int32Array(16);
  for (let o = 0; o < n * 64; o += 64) {
    for (let j = 0; j < 16; j++) M[j] = dv.getInt32(o + j * 4, true);
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) | 0; A = D; D = C; C = B;
      const s = S[(i >> 4) * 4 + (i & 3)];
      B = (B + ((F << s) | (F >>> (32 - s)))) | 0;
    }
    a0 = (a0 + A) | 0; b0 = (b0 + B) | 0; c0 = (c0 + C) | 0; d0 = (d0 + D) | 0;
  }
  const out = new Uint8Array(16), ov = new DataView(out.buffer);
  ov.setInt32(0, a0, true); ov.setInt32(4, b0, true); ov.setInt32(8, c0, true); ov.setInt32(12, d0, true);
  return out;
}
function rc4(key, data) {
  const s = new Uint8Array(256); for (let i = 0; i < 256; i++) s[i] = i;
  for (let i = 0, j = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; }
  const out = new Uint8Array(data.length);
  for (let n = 0, i = 0, j = 0; n < data.length; n++) {
    i = (i + 1) & 255; j = (j + s[i]) & 255; [s[i], s[j]] = [s[j], s[i]];
    out[n] = data[n] ^ s[(s[i] + s[j]) & 255];
  }
  return out;
}
const PAD = Uint8Array.from([0x28, 0xBF, 0x4E, 0x5E, 0x4E, 0x75, 0x8A, 0x41, 0x64, 0x00, 0x4E, 0x56, 0xFF, 0xFA, 0x01, 0x08, 0x2E, 0x2E, 0x00, 0xB6, 0xD0, 0x68, 0x3E, 0x80, 0x2F, 0x0C, 0xA9, 0xFE, 0x64, 0x53, 0x69, 0x7A]);
const pad32 = (pw) => cat(pw.slice(0, 32), PAD).slice(0, 32);

// =============================================================== PASSWORD PROTECT (AES-256)
function permBits({ print = true, copy = true, edit = true } = {}) {
  const b = (n) => 1 << (n - 1);
  let p = 0xFFFFF0C0;
  if (print) p |= b(3) | b(12);
  if (edit) p |= b(4) | b(11) | b(6) | b(9);
  if (copy) p |= b(5) | b(10);
  return p | 0;
}

/** Replaces every string and stream with an encrypted copy. */
async function transformObjects(doc, fnStr, fnStream, skipRef) {
  const ctx = doc.context;
  const walk = async (o) => {
    if (o instanceof PDFString || o instanceof PDFHexString) return fnStr(o);
    if (o instanceof PDFDict) {
      for (const [k, v] of o.entries()) { const nv = await walk(v); if (nv !== v) o.set(k, nv); }
    } else if (o instanceof PDFArray) {
      for (let i = 0; i < o.size(); i++) { const v = o.get(i); const nv = await walk(v); if (nv !== v) o.set(i, nv); }
    }
    return o;
  };
  for (const [ref, obj] of Array.from(ctx.enumerateIndirectObjects())) {
    if (skipRef && skipRef(ref)) continue;
    if (obj instanceof PDFStream) {
      await walk(obj.dict);
      const t = obj.dict.get(PDFName.of('Type'));
      if (t && (t.toString() === '/XRef' || t.toString() === '/ObjStm')) continue;
      const out = await fnStream(obj, ref);
      if (out) ctx.assign(ref, PDFRawStream.of(obj.dict, out));
    } else {
      const nv = await walk(obj);
      if (nv !== obj) ctx.assign(ref, nv);
    }
  }
}

/** Adds a password (AES-256, PDF 2.0 style). Returns new PDF bytes. */
export async function protectPdf(bytes, { userPassword = '', ownerPassword = '', allowPrint = true, allowCopy = true, allowEdit = true } = {}) {
  if (!userPassword && !ownerPassword) throw new Error('Enter a password.');
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const ctx = doc.context;
  const fileKey = rand(32);
  const up = pwBytes(userPassword);
  const op = pwBytes(ownerPassword || hex(rand(12)));
  const P = permBits({ print: allowPrint, copy: allowCopy, edit: allowEdit });

  const vs = rand(8), ks = rand(8);
  const U = cat(await hashR6(up, vs, new Uint8Array(0)), vs, ks);
  const UE = await cbcEncNoPad(await hashR6(up, ks, new Uint8Array(0)), ZERO16, fileKey);
  const vs2 = rand(8), ks2 = rand(8);
  const O = cat(await hashR6(op, vs2, U), vs2, ks2);
  const OE = await cbcEncNoPad(await hashR6(op, ks2, U), ZERO16, fileKey);
  const perms = new Uint8Array(16);
  new DataView(perms.buffer).setUint32(0, P >>> 0, true);
  perms.set([0xFF, 0xFF, 0xFF, 0xFF, 0x54, 0x61, 0x64, 0x62], 4); // FFFFFFFF, 'T', 'adb'
  perms.set(rand(4), 12);
  const Perms = await cbcEncNoPad(fileKey, ZERO16, perms);

  await transformObjects(
    doc,
    async (s) => PDFHexString.of(hex(await aesEncObj(fileKey, s.asBytes()))),
    async (st) => aesEncObj(fileKey, st.getContents()),
  );

  const H = (b) => PDFHexString.of(hex(b));
  const encDict = ctx.obj({
    Filter: 'Standard', V: 5, R: 6, Length: 256, P,
    CF: { StdCF: { AuthEvent: 'DocOpen', CFM: 'AESV3', Length: 32 } },
    StmF: 'StdCF', StrF: 'StdCF',
    O: H(O), U: H(U), OE: H(OE), UE: H(UE), Perms: H(Perms),
  });
  ctx.trailerInfo.Encrypt = ctx.register(encDict);
  if (!ctx.trailerInfo.ID) { const id = H(rand(16)); ctx.trailerInfo.ID = ctx.obj([id, id]); }
  return doc.save({ useObjectStreams: false });
}

// =============================================================== UNLOCK (remove password)
/**
 * Removes encryption using the given password. Returns decrypted bytes, or null when the file
 * is not encrypted, the password is wrong, or the file uses a feature we can't decrypt.
 */
export async function decryptPdf(bytes, password = '') {
  let doc;
  try { doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false, throwOnInvalidObject: false }); }
  catch { return null; }
  try {
    const ctx = doc.context;
    const encRef = ctx.trailerInfo.Encrypt;
    if (!encRef) return null;
    const E = ctx.lookup(encRef, PDFDict);
    const gN = (k, d) => { const v = E.lookup(PDFName.of(k)); return v instanceof PDFNumber ? v.asNumber() : d; };
    const gB = (k) => { const v = E.lookup(PDFName.of(k)); return v && v.asBytes ? v.asBytes() : null; };
    const filter = E.lookup(PDFName.of('Filter'));
    if (filter && filter.toString() !== '/Standard') return null;
    const V = gN('V', 0), R = gN('R', 2), P = gN('P', 0);
    const O = gB('O'), U = gB('U');
    const encMeta = (() => { const v = E.lookup(PDFName.of('EncryptMetadata')); return !(v && v.toString() === 'false'); })();
    const pw = pwBytes(password);

    // which cipher for streams / strings
    const cipherOf = (which) => {
      if (V < 4) return 'RC4';
      const cfName = E.lookup(PDFName.of(which));
      if (!cfName || cfName.toString() === '/Identity') return 'NONE';
      const cf = E.lookup(PDFName.of('CF'), PDFDict).lookup(PDFName.of(cfName.asString ? cfName.asString().slice(1) : cfName.toString().slice(1)), PDFDict);
      const m = cf.lookup(PDFName.of('CFM'));
      const s = m ? m.toString() : '/None';
      return s === '/AESV2' ? 'AESV2' : s === '/AESV3' ? 'AESV3' : s === '/V2' ? 'RC4' : 'NONE';
    };
    const stmC = cipherOf('StmF'), strC = cipherOf('StrF');

    let fileKey = null;
    if (V >= 5) {
      const OE = gB('OE'), UE = gB('UE');
      const u48 = U.slice(0, 48);
      if (eq(await hashR6(pw, U.slice(32, 40), new Uint8Array(0), R), U.slice(0, 32))) {
        fileKey = await cbcDecNoPad(await hashR6(pw, U.slice(40, 48), new Uint8Array(0), R), ZERO16, UE.slice(0, 32));
      } else if (eq(await hashR6(pw, O.slice(32, 40), u48, R), O.slice(0, 32))) {
        fileKey = await cbcDecNoPad(await hashR6(pw, O.slice(40, 48), u48, R), ZERO16, OE.slice(0, 32));
      }
    } else {
      const idArr = ctx.trailerInfo.ID ? ctx.lookup(ctx.trailerInfo.ID, PDFArray) : null;
      const id0 = idArr && idArr.size() ? idArr.lookup(0).asBytes() : new Uint8Array(0);
      const n = V === 1 ? 5 : Math.max(5, Math.min(16, (gN('Length', 40)) / 8));
      const pBytes = Uint8Array.of(P & 255, (P >> 8) & 255, (P >> 16) & 255, (P >>> 24) & 255);
      const keyFor = (padded) => {
        let h = md5(cat(padded, O.slice(0, 32), pBytes, id0, R >= 4 && !encMeta ? Uint8Array.of(255, 255, 255, 255) : new Uint8Array(0)));
        if (R >= 3) for (let i = 0; i < 50; i++) h = md5(h.slice(0, n));
        return h.slice(0, n);
      };
      const xor = (k, i) => k.map((b) => b ^ i);
      const userOk = (key) => {
        if (R === 2) return eq(rc4(key, PAD), U.slice(0, 32));
        let x = rc4(key, md5(cat(PAD, id0)));
        for (let i = 1; i <= 19; i++) x = rc4(xor(key, i), x);
        return eq(x, U.slice(0, 16));
      };
      let k = keyFor(pad32(pw));
      if (userOk(k)) fileKey = k;
      else {
        let h = md5(pad32(pw));
        if (R >= 3) for (let i = 0; i < 50; i++) h = md5(h);
        const ok = h.slice(0, R === 2 ? 5 : n);
        let x = O.slice(0, 32);
        if (R === 2) x = rc4(ok, x); else for (let i = 19; i >= 0; i--) x = rc4(xor(ok, i), x);
        k = keyFor(x);
        if (userOk(k)) fileKey = k;
      }
    }
    if (!fileKey) return null;

    const objKey = (ref, aes) => {
      const o = ref.objectNumber, g = ref.generationNumber;
      const ext = Uint8Array.of(o & 255, (o >> 8) & 255, (o >> 16) & 255, g & 255, (g >> 8) & 255);
      return md5(cat(fileKey, ext, aes ? te.encode('sAlT') : new Uint8Array(0))).slice(0, Math.min(fileKey.length + 5, 16));
    };
    const dec = async (cipher, ref, data) => {
      if (cipher === 'NONE') return data;
      if (cipher === 'AESV3') return aesDecObj(fileKey, data);
      if (cipher === 'AESV2') return aesDecObj(objKey(ref, true), data);
      return rc4(objKey(ref, false), data);
    };

    // transformObjects doesn't give strings their owner ref, so track the current one
    let cur = null;
    const encObjRef = encRef instanceof PDFRef ? encRef : null;
    await transformObjects(
      doc,
      async (s) => { const b = await dec(strC, cur, s.asBytes()); return PDFHexString.of(hex(b)); },
      async (st) => {
        const t = st.dict.get(PDFName.of('Type'));
        if (t && t.toString() === '/Metadata' && !encMeta) return null;
        const f = st.dict.get(PDFName.of('Filter'));
        if (f && f.toString().includes('/Crypt')) return null;
        return dec(stmC, cur, st.getContents());
      },
      (ref) => { cur = ref; return !!(encObjRef && ref.objectNumber === encObjRef.objectNumber); },
    );
    if (encObjRef) ctx.delete(encObjRef);
    delete ctx.trailerInfo.Encrypt;
    ctx.largestObjectNumber = Array.from(ctx.enumerateIndirectObjects()).reduce((m, [r]) => Math.max(m, r.objectNumber), 0);
    return await doc.save({ useObjectStreams: false });
  } catch (e) {
    console.warn('decrypt failed', e);
    return null;
  }
}

// =============================================================== geometry (handles rotated pages)
function geom(page) {
  const box = page.getCropBox ? page.getCropBox() : page.getMediaBox();
  const rot = ((page.getRotation().angle % 360) + 360) % 360;
  const w = box.width, h = box.height;
  return { x0: box.x, y0: box.y, w, h, rot, vw: rot % 180 ? h : w, vh: rot % 180 ? w : h };
}
/** visual point (origin bottom-left of the page as the reader sees it) to page space */
function toPage(g, vx, vy) {
  let px, py;
  if (g.rot === 0) { px = vx; py = vy; }
  else if (g.rot === 90) { px = g.w - vy; py = vx; }
  else if (g.rot === 180) { px = g.w - vx; py = g.h - vy; }
  else { px = vy; py = g.h - vx; }
  return { x: g.x0 + px, y: g.y0 + py };
}
/** place a w x h box so its centre sits at visual (cx,cy), turned `deg` anticlockwise as the reader sees it */
function placeCentered(g, cx, cy, w, h, deg) {
  const a = (deg * Math.PI) / 180;
  const vx = cx - ((w / 2) * Math.cos(a) - (h / 2) * Math.sin(a));
  const vy = cy - ((w / 2) * Math.sin(a) + (h / 2) * Math.cos(a));
  const { x, y } = toPage(g, vx, vy);
  return { x, y, rotate: degrees(deg + g.rot) };
}
const needsUnicode = (s) => /[^\x00-\x7E -ÿ]/.test(s);
async function fontFor(doc, text, bold) {
  if (!needsUnicode(text)) return doc.embedFont(bold ? StandardFonts.HelveticaBold : StandardFonts.Helvetica);
  doc.registerFontkit(globalThis.fontkit);
  const r = await fetch(bold ? 'DejaVuSans-Bold.ttf' : 'DejaVuSans.ttf');
  return doc.embedFont(new Uint8Array(await r.arrayBuffer()), { subset: true });
}
function hexRgb(h) {
  const m = /^#?([0-9a-f]{6})$/i.exec(h || '') || [0, '000000'];
  const n = parseInt(m[1], 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}
const inScope = (scope, i) => !scope || scope.has(i);

// =============================================================== PAGE NUMBERS
export async function addPageNumbers(bytes, { format = 'n', position = 'bottom-center', size = 11, start = 1, firstPage = 1, color = '#222222', margin = 28 } = {}) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const pages = doc.getPages(), total = pages.length;
  const col = hexRgb(color);
  pages.forEach((page, i) => {
    if (i < firstPage - 1) return;
    const n = start + (i - (firstPage - 1));
    const last = start + (total - firstPage);
    const text = format === 'page-n' ? `Page ${n}` : format === 'page-n-of-t' ? `Page ${n} of ${last}` : format === 'n-of-t' ? `${n} / ${last}` : String(n);
    const g = geom(page);
    const tw = font.widthOfTextAtSize(text, size);
    const [v, hAlign] = position.split('-');
    const vx = hAlign === 'left' ? margin : hAlign === 'right' ? g.vw - margin - tw : (g.vw - tw) / 2;
    const vy = v === 'top' ? g.vh - margin - size * 0.75 : margin;
    const { x, y } = toPage(g, vx, vy);
    page.drawText(text, { x, y, size, font, color: col, rotate: degrees(g.rot) });
  });
  return doc.save();
}

// =============================================================== WATERMARK
export async function addWatermark(bytes, { text = '', image = null, size = 64, opacity = 0.2, angle = 45, color = '#888888', layout = 'center', pages = null } = {}) {
  if (!text && !image) throw new Error('Type some text or choose an image.');
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const font = text ? await fontFor(doc, text, true) : null;
  let img = null;
  if (image) img = image.type === 'png' ? await doc.embedPng(image.bytes) : await doc.embedJpg(image.bytes);
  const col = hexRgb(color);
  const scope = pages ? new Set(pages) : null;
  doc.getPages().forEach((page, i) => {
    if (!inScope(scope, i)) return;
    const g = geom(page);
    let w, h;
    if (img) { w = g.vw * (layout === 'tile' ? 0.22 : 0.5); h = w * (img.height / img.width); }
    else { w = font.widthOfTextAtSize(text, size); h = size * 0.7; }
    const spots = [];
    if (layout === 'tile') {
      const gx = Math.max(w * 1.5, 120), gy = Math.max(h * 4, 120);
      let row = 0;
      for (let y = gy / 2; y < g.vh + gy; y += gy, row++) for (let x = (row % 2 ? gx / 2 : 0); x < g.vw + gx; x += gx) spots.push([x, y]);
    } else spots.push([g.vw / 2, g.vh / 2]);
    for (const [cx, cy] of spots) {
      if (layout === 'tile' && (cx < -w || cy < -h || cx > g.vw + w || cy > g.vh + h)) continue;
      const p = placeCentered(g, cx, cy, w, h, angle);
      if (img) page.drawImage(img, { x: p.x, y: p.y, width: w, height: h, rotate: p.rotate, opacity });
      else page.drawText(text, { x: p.x, y: p.y, size, font, color: col, rotate: p.rotate, opacity });
    }
  });
  return doc.save();
}

// =============================================================== CROP
/** margins in points, as the reader sees the page. Content outside is hidden (cropped), not erased. */
export async function cropPages(bytes, { top = 0, right = 0, bottom = 0, left = 0, pages = null } = {}) {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const scope = pages ? new Set(pages) : null;
  doc.getPages().forEach((page, i) => {
    if (!inScope(scope, i)) return;
    const g = geom(page);
    const m = { top, right, bottom, left };
    // visual margins to page-space margins
    const pm = g.rot === 0 ? { l: m.left, r: m.right, t: m.top, b: m.bottom }
      : g.rot === 90 ? { l: m.top, t: m.right, r: m.bottom, b: m.left }
        : g.rot === 180 ? { l: m.right, r: m.left, t: m.bottom, b: m.top }
          : { t: m.left, r: m.top, b: m.right, l: m.bottom };
    const nx = g.x0 + pm.l, ny = g.y0 + pm.b, nw = g.w - pm.l - pm.r, nh = g.h - pm.t - pm.b;
    if (nw < 20 || nh < 20) throw new Error('Those margins leave almost nothing of the page. Use smaller values.');
    page.setMediaBox(nx, ny, nw, nh);
    page.setCropBox(nx, ny, nw, nh);
  });
  return doc.save();
}

// =============================================================== PAGE SIZE
export const PAGE_SIZES = { a3: [841.89, 1190.55], a4: [595.28, 841.89], a5: [419.53, 595.28], letter: [612, 792], legal: [612, 1008] };

export async function resizePages(bytes, { size = 'a4', orientation = 'auto', mode = 'fit', margin = 0 } = {}) {
  const [bw, bh] = PAGE_SIZES[size] || PAGE_SIZES.a4;
  const src = await PDFDocument.load(bytes, { updateMetadata: false });
  const out = await PDFDocument.create();
  for (const page of src.getPages()) {
    const g = geom(page);
    const landscape = orientation === 'landscape' || (orientation === 'auto' && g.vw > g.vh);
    const W = landscape ? bh : bw, H = landscape ? bw : bh;
    const box = page.getCropBox ? page.getCropBox() : page.getMediaBox();
    const emb = await out.embedPage(page, { left: box.x, bottom: box.y, right: box.x + box.width, top: box.y + box.height });
    const aw = W - margin * 2, ah = H - margin * 2;
    const s = mode === 'fill' ? Math.max(aw / g.vw, ah / g.vh) : Math.min(aw / g.vw, ah / g.vh);
    const ox = (W - g.vw * s) / 2, oy = (H - g.vh * s) / 2;
    const np = out.addPage([W, H]);
    const o = g.rot === 0 ? [ox, oy] : g.rot === 90 ? [ox, oy + g.vh * s] : g.rot === 180 ? [ox + g.vw * s, oy + g.vh * s] : [ox + g.vw * s, oy];
    np.drawPage(emb, { x: o[0], y: o[1], xScale: s, yScale: s, rotate: degrees(-g.rot) });
  }
  return out.save();
}
