// Spelen met een controller (Bob 4-12): GameSir G8, Backbone, Razer Kishi, Xbox of PlayStation, via de Gamepad-API van de
// browser, ook in Safari op de iPhone. Alle merken gebruiken dezelfde "standaard"-indeling van de knoppen:
//   0 ✕/A  1 ○/B  2 □/X  3 △/Y  4 L1  5 R1  6 L2  7 R2  8 Select/Share  9 Start/Options  10 L3  11 R3  12-15 ↑ ↓ ← →
// Dit bestand leest de controller elk beeld uit. In een menu kiest het zelf (kruistoetsen of stick, ✕ = kiezen, ○ = terug);
// tijdens het spelen geeft het de stand door aan het spel (spelen). Het knoppenschema staat in de README.
// Zodra je de controller gebruikt, verdwijnen de schermknoppen (body.pad); raak je het scherm aan, dan komen ze terug.
// Safari geeft een controller pas aan de pagina na een eerste knopdruk. Die druk telt meteen mee: een knop die al
// ingedrukt is als we de controller voor het eerst zien, geldt als "net ingedrukt".

const DOOD = 0.16; // speling van de sticks: daaronder doet de stick niets
const as = (v) => (Math.abs(v) < DOOD ? 0 : (v - Math.sign(v) * DOOD) / (1 - DOOD));
const KIES = "button:not([disabled]), a[href], input[type=checkbox]";

/** Staat een element echt in beeld (niet verborgen, niet display:none)? */
export const zichtbaar = (el) => !!el && !el.closest("[hidden]") && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";

/**
 * lagen(): de bovenste menulaag die nu open is (een element), of null tijdens het spelen.
 * spelen(p, dt): tijdens het spelen, met p = { lx, ly, rx, ry, knop(i), druk(i), los(i), waarde(i) }.
 * terug(laag): ○ in een menu. start(laag): Start/Options in een menu (mag ontbreken).
 * eerst(laag): de knop die de focus krijgt als een menu opengaat (mag ontbreken).
 */
export function maakController({ lagen, spelen, terug, start, eerst }) {
  const vorig = new Map(); // per controller: welke knoppen het vorige beeld ingedrukt waren
  const gekozen = new WeakMap(); // per menulaag: de knop met de focus
  let laagNu = null, focus = null, focusNr = -1, herhaal = 0, richtingNu = null, aan = false;

  const zetPad = (ja) => { aan = ja; document.body.classList.toggle("pad", ja); if (!ja) zetFocus(null); };
  addEventListener("gamepadconnected", () => { zetPad(true); stap(0); }); // meteen uitlezen: de knop waarmee Safari hem doorgaf telt mee
  addEventListener("gamepaddisconnected", () => { if (!lees().length) zetPad(false); });
  addEventListener("pointerdown", () => { if (aan) zetPad(false); }, true); // het scherm aanraken = de schermknoppen terug

  function lees() { try { return navigator.getGamepads ? [...navigator.getGamepads()].filter((g) => g && g.connected !== false) : []; } catch { return []; } }

  function zetFocus(el) {
    if (focus === el) return;
    focus?.classList.remove("padFocus");
    focus = el;
    if (el) { el.classList.add("padFocus"); el.scrollIntoView?.({ block: "nearest", inline: "nearest" }); if (laagNu) gekozen.set(laagNu, el); }
  }
  const kandidaten = (laag) => [...laag.querySelectorAll(KIES)].filter(zichtbaar);

  /** De dichtstbijzijnde knop in een richting (dx, dy), zoals je met je ogen zou springen. */
  function buur(lijst, van, dx, dy) {
    const a = van.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, score = Infinity;
    for (const el of lijst) {
      if (el === van) continue;
      const b = el.getBoundingClientRect(), vx = b.left + b.width / 2 - ax, vy = b.top + b.height / 2 - ay;
      const voor = vx * dx + vy * dy, opzij = Math.abs(vx * dy - vy * dx);
      if (voor < 4 || opzij > voor * 2.5) continue; // alleen wat echt die kant op ligt
      const s = voor + opzij * 0.5; // de eerstvolgende rij gaat voor, ook als die wat opzij staat
      if (s < score) { score = s; best = el; }
    }
    return best;
  }

  function menu(laag, p, dt) {
    if (laag !== laagNu) { laagNu = laag; focus?.classList.remove("padFocus"); focus = null; focusNr = -1; }
    const lijst = kandidaten(laag);
    if (!lijst.length) return;
    if (focus && !lijst.includes(focus) && focusNr >= 0) zetFocus(lijst[Math.min(focusNr, lijst.length - 1)]); // de knoppen zijn opnieuw getekend: zelfde plek
    if (!focus || !lijst.includes(focus)) {
      const terugEl = gekozen.get(laag);
      zetFocus(terugEl && lijst.includes(terugEl) ? terugEl : (eerst?.(laag, lijst) ?? lijst.find((el) => el.classList.contains("aan")) ?? lijst[0]));
    }
    // kiezen met de kruistoetsen of de linkerstick; vasthouden = blijven doorlopen
    const r = p.knop(12) || p.ly < -0.55 ? "op" : p.knop(13) || p.ly > 0.55 ? "neer" : p.knop(14) || p.lx < -0.55 ? "links" : p.knop(15) || p.lx > 0.55 ? "rechts" : null;
    if (r !== richtingNu) { richtingNu = r; herhaal = 0.42; if (r) stapFocus(r, lijst); }
    else if (r && (herhaal -= dt) <= 0) { herhaal = 0.14; stapFocus(r, lijst); }
    // de rechterstick schuift een lange lijst (zoals de wijzigingen)
    const rol = laag.querySelector("[data-pad-rol]");
    if (rol && p.ry) rol.scrollTop += p.ry * dt * 900;
    focusNr = lijst.indexOf(focus);
    if (p.druk(0) && focus) focus.click();
    else if (p.druk(1)) terug?.(laag);
    else if (p.druk(9)) start?.(laag);
  }
  function stapFocus(r, lijst) {
    const [dx, dy] = { op: [0, -1], neer: [0, 1], links: [-1, 0], rechts: [1, 0] }[r];
    const b = buur(lijst, focus, dx, dy);
    if (b) zetFocus(b);
  }

  /** Elk beeld aanroepen (ook in de menu's). */
  function stap(dt) {
    const pads = lees();
    if (!pads.length) return;
    // de controller die het laatst iets deed; meestal is er maar één
    const g = pads.find((x) => x.buttons.some((b) => b.pressed)) ?? pads[0];
    const oud = vorig.get(g.index) ?? [], nu = g.buttons.map((b) => b.pressed || b.value > 0.5);
    vorig.set(g.index, nu);
    const p = {
      lx: as(g.axes[0] ?? 0), ly: as(g.axes[1] ?? 0), rx: as(g.axes[2] ?? 0), ry: as(g.axes[3] ?? 0),
      knop: (i) => !!nu[i], druk: (i) => !!nu[i] && !oud[i], los: (i) => !nu[i] && !!oud[i],
      waarde: (i) => g.buttons[i]?.value ?? (nu[i] ? 1 : 0),
      anders: (...i) => i.some((k) => !!nu[k] !== !!oud[k]),
    };
    const iets = p.lx || p.ly || p.rx || p.ry || nu.some(Boolean);
    if (iets && !aan) zetPad(true);
    if (!aan) return;
    const laag = lagen();
    if (laag) menu(laag, p, dt);
    else { if (laagNu) { laagNu = null; zetFocus(null); } richtingNu = null; spelen(p, dt); }
  }
  return { stap, get aan() { return aan; } };
}
