// Paste into the DevTools Console on a Linear issue page (one with sub-issues and activity, e.g. BL-943).
// Copies a JSON of the page's design tokens and key parts (everything right of the side nav) to the clipboard.
(() => {
  const NAV_RIGHT = 300; // skip the side nav; it was measured separately (measure-nav.js)
  const r = (n) => Math.round(n * 10) / 10;
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
  const style = (el) => {
    const s = getComputedStyle(el), b = el.getBoundingClientRect();
    const hasBorder = ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(s[`border${k}Width`]) > 0);
    return {
      tag: el.tagName.toLowerCase(), text: (ownText(el) || el.getAttribute("aria-label") || "").slice(0, 40),
      x: r(b.x), y: r(b.y), w: r(b.width), h: r(b.height),
      font: `${s.fontFamily.split(",")[0]} ${s.fontSize}/${s.lineHeight} w${s.fontWeight} ls${s.letterSpacing}`,
      color: s.color, bg: s.backgroundColor !== "rgba(0, 0, 0, 0)" ? s.backgroundColor : "",
      radius: s.borderRadius !== "0px" ? s.borderRadius : "",
      border: hasBorder ? `${s.borderTopWidth} ${s.borderRightWidth} ${s.borderBottomWidth} ${s.borderLeftWidth} ${s.borderTopColor}` : "",
      shadow: s.boxShadow !== "none" ? s.boxShadow : "", padding: s.padding, gap: s.gap !== "normal" ? s.gap : "",
    };
  };
  const visible = [...document.querySelectorAll("body *")].filter((el) => {
    const b = el.getBoundingClientRect(), s = getComputedStyle(el);
    return b.width && b.height && b.left >= NAV_RIGHT && b.top < innerHeight && b.bottom > 0 && s.visibility !== "hidden" && s.opacity !== "0";
  });

  // 1. Tokens: every distinct value, with how often it appears and one example.
  const tally = (pick) => {
    const m = new Map();
    for (const el of visible) {
      const v = pick(el); if (!v) continue;
      const e = m.get(v) ?? { n: 0, eg: (ownText(el) || el.tagName.toLowerCase()).slice(0, 30) }; e.n++; m.set(v, e);
    }
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 25).map(([v, e]) => `${e.n}× ${v}  (e.g. ${e.eg})`);
  };
  const cs = (el) => getComputedStyle(el);
  const tokens = {
    text: tally((el) => (ownText(el) ? `${cs(el).fontSize}/${cs(el).lineHeight} w${cs(el).fontWeight} ${cs(el).color}` : "")),
    backgrounds: tally((el) => (cs(el).backgroundColor !== "rgba(0, 0, 0, 0)" ? cs(el).backgroundColor : "")),
    borders: tally((el) => { const s = cs(el); return parseFloat(s.borderTopWidth) || parseFloat(s.borderBottomWidth) ? `${s.borderTopWidth}/${s.borderBottomWidth} ${s.borderTopColor}` : ""; }),
    radii: tally((el) => (cs(el).borderRadius !== "0px" ? cs(el).borderRadius : "")),
    shadows: tally((el) => (cs(el).boxShadow !== "none" ? cs(el).boxShadow : "")),
    rowHeights: tally((el) => { const h = Math.round(el.getBoundingClientRect().height); return (el.matches("a, button, [role=button], [role=row], li") && h >= 24 && h <= 64) ? `${h}px` : ""; }),
  };

  // 2. Key parts, found by their words, with their ancestors (to catch the row, card and section boxes).
  const find = (words) => visible.find((el) => ownText(el) === words);
  const chain = (el, depth = 5) => { const out = []; for (let e = el, i = 0; e && i < depth && e !== document.body; e = e.parentElement, i++) out.push(style(e)); return out; };
  const anchors = {};
  for (const w of ["Activity", "Properties", "Labels", "Project", "Related", "Sub-issues", "Unsubscribe", "Leave a reply...", "Add sub-issues"]) { const el = find(w); if (el) anchors[w] = chain(el); }
  const title = visible.filter((el) => ownText(el).length > 8).sort((a, b) => parseFloat(cs(b).fontSize) - parseFloat(cs(a).fontSize))[0];
  if (title) anchors.title = chain(title, 3);
  anchors.buttons = visible.filter((el) => el.matches("button, [role=button]") && el.getBoundingClientRect().height <= 40).slice(0, 15).map(style);
  anchors.activityRows = (() => { const a = find("Activity"); if (!a) return []; const sec = a.closest("section, div"); return [...(sec?.parentElement?.querySelectorAll("*") ?? [])].filter((el) => / ago$/.test(ownText(el))).slice(0, 6).map((el) => chain(el, 4)); })();

  const out = { url: location.href, viewport: `${innerWidth}x${innerHeight}`, bodyFont: cs(document.body).fontFamily, tokens, anchors };
  copy(JSON.stringify(out, null, 1));
  console.log("Copied Linear issue measurements:", out);
})();
