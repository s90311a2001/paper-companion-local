/* pdfann.js — read/write standard PDF annotations with pdf-lib.
   Items use PDF user-space coordinates; page index is 0-based. */
(function (root) {
  const L = (typeof PDFLib !== 'undefined') ? PDFLib : require('pdf-lib');
  const { PDFName, PDFArray, PDFDict, PDFNumber, PDFString, PDFHexString, PDFRef, PDFStream } = L;
  const N = (s) => PDFName.of(s);
  const MANAGED = ['Highlight', 'Underline', 'StrikeOut', 'Squiggly', 'Ink', 'FreeText', 'Text'];
  const OTHER_SHOWN = ['Square', 'Circle', 'Line', 'Polygon', 'PolyLine', 'Stamp', 'Caret', 'FileAttachment'];
  const r3 = (n) => Math.round(n * 1000) / 1000;
  const refKey = (r) => r.objectNumber + ' ' + r.generationNumber;

  function look(doc, o) { return o == null ? undefined : doc.context.lookup(o); }
  function nums(doc, o) {
    o = look(doc, o);
    if (!(o instanceof PDFArray)) return null;
    return o.asArray().map((x) => { x = look(doc, x); return x instanceof PDFNumber ? x.asNumber() : 0; });
  }
  function txt(doc, o) {
    o = look(doc, o);
    return (o instanceof PDFString || o instanceof PDFHexString) ? o.decodeText() : '';
  }
  function name(doc, o) {
    o = look(doc, o);
    return o instanceof PDFName ? o.decodeText() : '';
  }
  function num(doc, o, d) { o = look(doc, o); return o instanceof PDFNumber ? o.asNumber() : d; }
  function colorOf(c, d) {
    if (!c || !c.length) return d;
    if (c.length === 1) return [c[0], c[0], c[0]];
    if (c.length === 4) return [1 - Math.min(1, c[0] + c[3]), 1 - Math.min(1, c[1] + c[3]), 1 - Math.min(1, c[2] + c[3])];
    return c.slice(0, 3);
  }
  function normRect(r) {
    return [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])];
  }
  function quadsBounds(qs) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const q of qs) for (let i = 0; i < 8; i += 2) {
      x1 = Math.min(x1, q[i]); x2 = Math.max(x2, q[i]); y1 = Math.min(y1, q[i + 1]); y2 = Math.max(y2, q[i + 1]);
    }
    return [x1, y1, x2, y2];
  }
  function pathsBounds(ps, pad) {
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const p of ps) for (let i = 0; i < p.length; i += 2) {
      x1 = Math.min(x1, p[i]); x2 = Math.max(x2, p[i]); y1 = Math.min(y1, p[i + 1]); y2 = Math.max(y2, p[i + 1]);
    }
    return [x1 - pad, y1 - pad, x2 + pad, y2 + pad];
  }

  /* Look at one annotation entry and say how to treat it. */
  function classify(doc, entry) {
    const d = look(doc, entry);
    if (!(d instanceof PDFDict)) return { kind: 'keep' };
    const st = name(doc, d.get(N('Subtype')));
    if (st === 'Popup') {
      const p = d.get(N('Parent'));
      return { kind: 'popup', parent: p instanceof PDFRef ? refKey(p) : null, dict: d };
    }
    if (!(entry instanceof PDFRef)) return { kind: 'keep' };
    if (d.get(N('IRT'))) return { kind: 'keep' };           // reply threads: leave untouched
    if (MANAGED.includes(st) || OTHER_SHOWN.includes(st)) return { kind: 'managed', subtype: st, dict: d };
    return { kind: 'keep' };
  }

  function parsePaperId(doc) {
    try { return txt(doc, doc.getInfoDict().get(N('PaperReaderID'))) || null; } catch (e) { return null; }
  }
  function isSigned(doc) {
    try {
      const af = look(doc, doc.catalog.get(N('AcroForm')));
      if (af instanceof PDFDict) return (num(doc, af.get(N('SigFlags')), 0) & 1) === 1;
    } catch (e) { }
    return false;
  }

  /* Read every annotation the app understands. */
  function parse(doc) {
    const items = [];
    const pages = doc.getPages();
    pages.forEach((page, pi) => {
      const annots = look(doc, page.node.get(N('Annots')));
      if (!(annots instanceof PDFArray)) return;
      for (const entry of annots.asArray()) {
        const c = classify(doc, entry);
        if (c.kind !== 'managed') continue;
        const d = c.dict, st = c.subtype;
        const it = {
          id: txt(doc, d.get(N('NM'))) || ('pdf-' + refKey(entry).replace(' ', '-')),
          page: pi, ref: refKey(entry), dirty: false,
          color: colorOf(nums(doc, d.get(N('C'))), [1, 0.85, 0.2]),
          opacity: num(doc, d.get(N('CA')), 1),
          text: txt(doc, d.get(N('Contents'))),
          author: txt(doc, d.get(N('T'))),
          rect: normRect(nums(doc, d.get(N('Rect'))) || [0, 0, 0, 0]),
        };
        if (['Highlight', 'Underline', 'StrikeOut', 'Squiggly'].includes(st)) {
          const qp = nums(doc, d.get(N('QuadPoints'))) || [];
          it.quads = [];
          for (let i = 0; i + 7 < qp.length; i += 8) it.quads.push(qp.slice(i, i + 8));
          if (!it.quads.length) { const r = it.rect; it.quads = [[r[0], r[3], r[2], r[3], r[0], r[1], r[2], r[1]]]; }
          it.type = st === 'Highlight' ? 'highlight' : st === 'Underline' ? 'underline' : 'other';
          if (it.type === 'other') it.subtype = st;
        } else if (st === 'Ink') {
          const il = look(doc, d.get(N('InkList')));
          it.type = 'ink';
          it.paths = il instanceof PDFArray ? il.asArray().map((p) => nums(doc, p) || []) : [];
          const bs = look(doc, d.get(N('BS')));
          it.width = bs instanceof PDFDict ? num(doc, bs.get(N('W')), 1.5) : 1.5;
        } else if (st === 'FreeText') {
          it.type = 'freetext';
          const da = txt(doc, d.get(N('DA')));
          const m = da.match(/([\d.]+)\s+Tf/); it.fontSize = m ? parseFloat(m[1]) : 11;
          const cm = da.match(/([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+rg/);
          it.color = cm ? [+cm[1], +cm[2], +cm[3]] : [0.1, 0.1, 0.1];
        } else if (st === 'Text') {
          it.type = 'note';
        } else {
          it.type = 'other'; it.subtype = st;
        }
        items.push(it);
      }
    });
    return { items, paperId: parsePaperId(doc), signed: isSigned(doc) };
  }

  /* ---------- appearance streams ---------- */
  const f = (n) => String(r3(n));
  const rgb = (c) => c.map(f).join(' ');
  function ap(doc, rect, content, resources) {
    const s = doc.context.stream(content, {
      Type: 'XObject', Subtype: 'Form', BBox: rect.map(r3), Resources: resources || {},
    });
    return doc.context.register(s);
  }
  function gs(op) { return { ExtGState: { GS0: { Type: 'ExtGState', CA: op, ca: op, BM: 'Multiply' } } }; }
  function base(doc, it, subtype, rect, pageRef) {
    const o = {
      Type: 'Annot', Subtype: subtype, Rect: rect.map(r3), F: 4, P: pageRef,
      NM: PDFHexString.fromText(it.id), M: PDFString.fromDate(new Date()),
      C: it.color.map(r3), T: PDFHexString.fromText(it.author || '我'),
    };
    if (it.text) o.Contents = PDFHexString.fromText(it.text);
    return o;
  }

  function buildHighlight(doc, it, pageRef) {
    const rect = quadsBounds(it.quads);
    const op = it.opacity == null ? 1 : it.opacity;
    let c = '/GS0 gs ' + rgb(it.color) + ' rg\n';
    for (const q of it.quads) c += `${f(q[0])} ${f(q[1])} m ${f(q[2])} ${f(q[3])} l ${f(q[6])} ${f(q[7])} l ${f(q[4])} ${f(q[5])} l h f\n`;
    const o = base(doc, it, 'Highlight', rect, pageRef);
    o.QuadPoints = it.quads.flat().map(r3); o.CA = op;
    o.AP = { N: ap(doc, rect, c, gs(op)) };
    return o;
  }
  function buildUnderline(doc, it, pageRef) {
    const rect = quadsBounds(it.quads);
    let c = rgb(it.color) + ' RG\n';
    for (const q of it.quads) {
      const h = Math.abs(q[1] - q[5]) || 10, t = Math.max(0.6, h / 15);
      c += `${f(t)} w ${f(q[4])} ${f(q[5] + t)} m ${f(q[6])} ${f(q[7] + t)} l S\n`;
    }
    const o = base(doc, it, 'Underline', rect, pageRef);
    o.QuadPoints = it.quads.flat().map(r3);
    o.AP = { N: ap(doc, rect, c) };
    return o;
  }
  function buildInk(doc, it, pageRef) {
    const w = it.width || 1.5;
    const rect = pathsBounds(it.paths, w);
    const op = it.opacity == null ? 1 : it.opacity;
    let c = (op < 1 ? '/GS0 gs ' : '') + `1 J 1 j ${f(w)} w ${rgb(it.color)} RG\n`;
    for (const p of it.paths) {
      if (p.length < 2) continue;
      c += `${f(p[0])} ${f(p[1])} m `;
      if (p.length === 2) c += `${f(p[0] + 0.01)} ${f(p[1])} l `;
      for (let i = 2; i < p.length; i += 2) c += `${f(p[i])} ${f(p[i + 1])} l `;
      c += 'S\n';
    }
    const o = base(doc, it, 'Ink', rect, pageRef);
    o.InkList = it.paths.map((p) => p.map(r3));
    o.BS = { W: w, S: 'S' };
    if (op < 1) o.CA = op;
    o.AP = { N: ap(doc, rect, c, op < 1 ? { ExtGState: { GS0: { Type: 'ExtGState', CA: op, ca: op } } } : {}) };
    return o;
  }
  function buildFreeText(doc, it, pageRef, png) {
    const rect = it.rect;
    const fs = it.fontSize || 11;
    const o = base(doc, it, 'FreeText', rect, pageRef);
    o.C = undefined;
    delete o.C;
    o.DA = PDFString.of(`/Helv ${f(fs)} Tf ${rgb(it.color)} rg`);
    o.DS = PDFString.of(`font: ${f(fs)}pt "PingFang TC", Helvetica, sans-serif; color: #${it.color.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`);
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    o.RC = PDFHexString.fromText(`<?xml version="1.0"?><body xmlns="http://www.w3.org/1999/xhtml" xmlns:xfa="http://www.xfa.org/schema/xfa-data/1.0/" xfa:APIVersion="Acrobat:11.0.0" xfa:spec="2.0.2">${(it.text || '').split('\n').map((l) => '<p>' + esc(l) + '</p>').join('')}</body>`);
    o.BS = { W: 0 };
    if (png) {
      const img = png; // PDFImage from doc.embedPng
      const w = rect[2] - rect[0], h = rect[3] - rect[1];
      const c = `q ${f(w)} 0 0 ${f(h)} ${f(rect[0])} ${f(rect[1])} cm /Im0 Do Q`;
      o.AP = { N: ap(doc, rect, c, { XObject: { Im0: img.ref } }) };
    }
    return o;
  }
  function buildNote(doc, it, pageRef, selfRef) {
    const x = it.rect[0], y = it.rect[1];
    const rect = [x, y, x + 20, y + 20];
    const c = `${rgb(it.color)} rg 0.35 0.3 0.2 RG 0.6 w ${f(x + 1.5)} ${f(y + 1.5)} 17 17 re B\n` +
      `0.25 0.22 0.15 RG 1.1 w ${f(x + 5)} ${f(y + 14)} m ${f(x + 15)} ${f(y + 14)} l ${f(x + 5)} ${f(y + 10)} m ${f(x + 15)} ${f(y + 10)} l ${f(x + 5)} ${f(y + 6)} m ${f(x + 11)} ${f(y + 6)} l S`;
    const o = base(doc, it, 'Text', rect, pageRef);
    o.Name = 'Comment'; o.Open = false;
    o.AP = { N: ap(doc, rect, c) };
    const popup = doc.context.obj({
      Type: 'Annot', Subtype: 'Popup', Parent: selfRef, Open: false, F: 28,
      Rect: [r3(x + 24), r3(y - 120), r3(x + 24 + 220), r3(y + 20)],
    });
    const pref = doc.context.register(popup);
    o.Popup = pref;
    return { dict: o, popupRef: pref };
  }

  /* Write items into the document. Returns a map item.id -> new ref key.
     pngFor(item) -> Uint8Array|null renders free-text appearance. */
  async function apply(doc, items, opts) {
    opts = opts || {};
    const ctx = doc.context;
    const pages = doc.getPages();
    const newRefs = {};
    for (let pi = 0; pi < pages.length; pi++) {
      const page = pages[pi];
      const pageItems = items.filter((it) => it.page === pi);
      const old = look(doc, page.node.get(N('Annots')));
      const entries = old instanceof PDFArray ? old.asArray() : [];
      const present = new Set();
      const keepable = new Set(pageItems.filter((it) => !it.dirty && it.ref).map((it) => it.ref));
      const out = [];
      const popups = [];
      const keptManaged = new Set();
      for (const e of entries) {
        const c = classify(doc, e);
        if (c.kind === 'keep') { out.push(e); continue; }
        if (c.kind === 'popup') { popups.push([e, c.parent]); continue; }
        const k = refKey(e);
        present.add(k);
        if (keepable.has(k)) { out.push(e); keptManaged.add(k); }
      }
      for (const [e, parent] of popups) {
        // keep popups of kept parents, or of parents we never managed
        if (!parent || keptManaged.has(parent) || !present.has(parent)) out.push(e);
      }
      for (const it of pageItems) {
        if (!it.dirty && it.ref && keptManaged.has(it.ref)) continue;
        if (it.type === 'other') continue; // can't rebuild foreign types
        const selfRef = ctx.nextRef();
        let dict, extra = null;
        if (it.type === 'highlight') dict = buildHighlight(doc, it, page.ref);
        else if (it.type === 'underline') dict = buildUnderline(doc, it, page.ref);
        else if (it.type === 'ink') { if (!it.paths || !it.paths.length) continue; dict = buildInk(doc, it, page.ref); }
        else if (it.type === 'freetext') {
          let img = null;
          if (opts.pngFor) { const bytes = await opts.pngFor(it); if (bytes) img = await doc.embedPng(bytes); }
          dict = buildFreeText(doc, it, page.ref, img);
        } else if (it.type === 'note') { const r = buildNote(doc, it, page.ref, selfRef); dict = r.dict; extra = r.popupRef; }
        else continue;
        ctx.assign(selfRef, ctx.obj(dict));
        out.push(selfRef);
        if (extra) out.push(extra);
        newRefs[it.id] = refKey(selfRef);
      }
      if (out.length) page.node.set(N('Annots'), ctx.obj(out));
      else page.node.delete(N('Annots'));
    }
    if (opts.paperId) doc.getInfoDict().set(N('PaperReaderID'), PDFHexString.fromText(opts.paperId));
    return newRefs;
  }

  const api = { parse, apply, quadsBounds, pathsBounds };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PdfAnn = api;
})(this);
