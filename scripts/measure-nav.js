// Paste into the DevTools Console on linear.app. Copies the side nav's computed styles to the clipboard.
(() => {
  const NAV_RIGHT = 320; // the rail + panel sit in the left ~292px
  const r = (n) => Math.round(n * 10) / 10;
  const rows = [];
  const seen = new Set();
  for (const el of document.querySelectorAll("body *")) {
    const b = el.getBoundingClientRect();
    if (!b.width || !b.height || b.right > NAV_RIGHT || b.bottom > window.innerHeight) continue;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden" || s.opacity === "0") continue;
    const ownText = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(" ").trim();
    const isIcon = el.tagName === "svg";
    const hasFill = s.backgroundColor !== "rgba(0, 0, 0, 0)";
    const hasBorder = ["Top", "Right", "Bottom", "Left"].some((k) => parseFloat(s[`border${k}Width`]) > 0);
    const isRow = (el.tagName === "A" || el.getAttribute("role") === "button" || el.tagName === "BUTTON") && b.height <= 40;
    if (!(ownText || isIcon || hasFill || hasBorder || isRow)) continue;
    const key = `${r(b.x)},${r(b.y)},${r(b.width)},${r(b.height)},${ownText}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      kind: isIcon ? "icon" : ownText ? "text" : isRow ? "row" : "box",
      text: ownText.slice(0, 32),
      tag: el.tagName.toLowerCase(),
      x: r(b.x), y: r(b.y), w: r(b.width), h: r(b.height),
      padding: s.padding, margin: s.margin, gap: s.gap,
      font: `${s.fontFamily.split(",")[0]} ${s.fontSize}/${s.lineHeight} w${s.fontWeight} ls${s.letterSpacing}`,
      color: s.color, bg: s.backgroundColor, radius: s.borderRadius,
      border: hasBorder ? `${s.borderTopWidth} ${s.borderRightWidth} ${s.borderBottomWidth} ${s.borderLeftWidth} ${s.borderRightColor}` : "",
      shadow: s.boxShadow !== "none" ? s.boxShadow : "",
    });
  }
  rows.sort((a, b) => a.y - b.y || a.x - b.x);
  const out = JSON.stringify({ viewport: [innerWidth, innerHeight], dpr: devicePixelRatio, rows });
  copy(out);
  console.log(`Copied ${rows.length} nav elements (${out.length} chars). Paste them into Claude Code.`);
})();
