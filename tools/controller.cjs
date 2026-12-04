// Test van de controllerbesturing (src/controller.js) met een nepcontroller in Chromium, op telefoonformaat.
//   node tools/controller.cjs [uitmap]
// navigator.getGamepads wordt vervangen. Zoals in Safari bestaat de controller pas na de eerste knopdruk; die druk moet meetellen.
// Controleert: menu's (focus, kiezen, terug), richten, kijker, zoomen, schieten, verdieping, lopen, einde van een ronde,
// de schermknoppen weg en terug, en het kooigevecht.
const { chromium } = require("/root/tools/pw/node_modules/playwright-core");
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const UIT = process.argv[2] ?? "/tmp/fbs/controller";
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".glb": "model/gltf-binary", ".webmanifest": "application/manifest+json" };

const NEP = () => {
  const pad = (window.__pad = { aan: false, knoppen: Array(17).fill(0), assen: [0, 0, 0, 0] });
  navigator.getGamepads = () => pad.aan ? [{ index: 0, id: "Nep G8 (STANDARD GAMEPAD)", connected: true, mapping: "standard", timestamp: performance.now(),
    axes: pad.assen.slice(), buttons: pad.knoppen.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })) }, null, null, null] : [null, null, null, null];
  window.__beeld = 0; const tel = () => { window.__beeld++; requestAnimationFrame(tel); }; requestAnimationFrame(tel);
};

let goed = 0, fout = 0;
const check = (naam, ok, extra = "") => { ok ? goed++ : fout++; console.log(`${ok ? "goed" : "FOUT"}  ${naam}${extra ? "  (" + extra + ")" : ""}`); };

(async () => {
  fs.mkdirSync(UIT, { recursive: true });
  const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  await ctx.route("http://spel.test/**", (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) return route.fulfill({ status: 404, body: "nee" });
    route.fulfill({ status: 200, body: fs.readFileSync(f), contentType: TYPE[path.extname(f)] ?? "application/octet-stream" });
  });
  await ctx.addInitScript(NEP);
  await ctx.addInitScript(() => { try { localStorage.setItem("fbs-gezien", window.APP_VERSIE ?? "x"); localStorage.setItem("fbs-wijzigingen-uit", "ja"); } catch {} });
  const page = await ctx.newPage();
  const fouten = [];
  page.on("pageerror", (e) => fouten.push("pageerror: " + e.message));

  const beelden = async (n = 2) => { const b = await page.evaluate(() => window.__beeld); await page.waitForFunction((d) => window.__beeld >= d, b + n, { timeout: 60000 }); };
  const zet = (i, v) => page.evaluate(([i, v]) => { window.__pad.knoppen[i] = v; }, [i, v]);
  const as = (i, v) => page.evaluate(([i, v]) => { window.__pad.assen[i] = v; }, [i, v]);
  const druk = async (i) => { await zet(i, 1); await beelden(2); await zet(i, 0); await beelden(2); };
  const focus = () => page.evaluate(() => { const f = document.querySelector(".padFocus"); return f ? f.id || f.classList[0] : null; });
  const pad = () => page.evaluate(() => document.body.classList.contains("pad"));
  const zichtbaar = (s) => page.evaluate((s) => { const el = document.querySelector(s); return !!el && !el.closest("[hidden]") && el.getClientRects().length > 0; }, s);
  const s = (f) => page.evaluate(f);

  await page.goto("http://spel.test/");
  await page.waitForSelector("#start:not([hidden])", { timeout: 180000 });
  await beelden(2);
  check("zonder controller: geen pad-stand", !(await pad()));

  // ---- beginscherm: de controller verschijnt pas mét de eerste druk (↓), en die druk telt meteen ----
  await page.evaluate(() => { window.__pad.knoppen[13] = 1; window.__pad.aan = true; dispatchEvent(new Event("gamepadconnected")); });
  await beelden(1); await zet(13, 0); await beelden(2);
  check("eerste druk telt: focus is van Begin naar beneden gegaan", ["optieKnop", "makersKnop"].includes(await focus()), await focus());
  check("pad-stand aan", await pad());
  await page.screenshot({ path: `${UIT}/1-start-focus.png` });
  await druk(14); // ← naar Opties
  check("← kiest Opties", (await focus()) === "optieKnop", await focus());
  await druk(0);
  check("✕ opent de opties", await zichtbaar("#opties"));
  check("focus in de opties", !!(await s(() => document.querySelector("#opties .padFocus"))));
  await page.screenshot({ path: `${UIT}/2-opties.png` });
  const optie0 = await s(() => document.querySelector("#optieLijst button b")?.textContent);
  await druk(0);
  const optie1 = await s(() => document.querySelector("#optieLijst button b")?.textContent);
  check("✕ zet een optie om", optie0 !== optie1, `${optie0} → ${optie1}`);
  await druk(0); // terugzetten
  check("focus blijft op dezelfde optie", (await s(() => [...document.querySelectorAll("#optieLijst button")].indexOf(document.querySelector(".padFocus")))) === 0);
  await druk(1);
  check("○ sluit de opties", !(await zichtbaar("#opties")));
  await druk(12);
  check("↑ terug naar Begin", (await focus()) === "begin", await focus());
  await druk(0);
  await page.waitForFunction(() => window.__spel.spel.bezig, null, { timeout: 60000 });
  check("✕ op Begin start de ronde", await s(() => window.__spel.spel.bezig && document.querySelector("#start").hidden));

  // ---- spelen ----
  check("schermknoppen weg (vuurknop)", !(await zichtbaar("#vuur")));
  check("schermknoppen weg (zoomschuif)", !(await zichtbaar("#zoom")));
  const y0 = await s(() => window.__spel.kijk.yaw), p0 = await s(() => window.__spel.kijk.pitch);
  await as(2, 1); await beelden(4); await as(2, 0); await beelden(1);
  const y1 = await s(() => window.__spel.kijk.yaw);
  check("rechterstick rechts = naar rechts kijken", y1 < y0 - 0.01, `${y0.toFixed(3)} → ${y1.toFixed(3)}`);
  await as(3, -1); await beelden(4); await as(3, 0); await beelden(1);
  const p1 = await s(() => window.__spel.kijk.pitch);
  check("rechterstick omhoog = omhoog kijken", p1 > p0 + 0.005, `${p0.toFixed(3)} → ${p1.toFixed(3)}`);
  // klein duwtje = heel weinig (fijn richten)
  const y2 = await s(() => window.__spel.kijk.yaw);
  await as(2, 0.3); await beelden(4); await as(2, 0); await beelden(1);
  const y3 = await s(() => window.__spel.kijk.yaw);
  check("klein duwtje draait veel minder", Math.abs(y3 - y2) < Math.abs(y1 - y0) * 0.35, `${Math.abs(y3 - y2).toFixed(4)} tegen ${Math.abs(y1 - y0).toFixed(4)}`);

  await zet(6, 1); await beelden(2);
  check("L2 vasthouden = door de kijker", await s(() => document.body.classList.contains("scoop") && window.__spel.kijk.zoom > 1.5));
  const z0 = await s(() => window.__spel.kijk.zoom);
  await as(1, -1); await beelden(4); await as(1, 0); await beelden(1);
  const z1 = await s(() => window.__spel.kijk.zoom);
  check("linkerstick omhoog = verder inzoomen", z1 > z0 * 1.1, `${z0.toFixed(1)}× → ${z1.toFixed(1)}×`);
  // door de kijker draait de rechterstick fijner
  const ys0 = await s(() => window.__spel.kijk.yaw);
  await as(2, 1); await beelden(4); await as(2, 0); await beelden(1);
  const ys1 = await s(() => window.__spel.kijk.yaw);
  check("door de kijker draait hij fijner", Math.abs(ys1 - ys0) > 0 && Math.abs(ys1 - ys0) < Math.abs(y1 - y0) * 0.5, `${Math.abs(ys1 - ys0).toFixed(4)}`);
  await page.screenshot({ path: `${UIT}/3-kijker.png` });
  await s(() => window.__spel.herlaadNul());
  const k0 = await s(() => window.__spel.spel.kogels);
  await druk(7);
  const k1 = await s(() => window.__spel.spel.kogels);
  check("R2 = schieten", k1 === k0 - 1, `${k0} → ${k1}`);
  await zet(6, 0); await beelden(2);
  check("L2 los = uit de kijker", await s(() => window.__spel.kijk.zoom === 1));

  const st0 = await s(() => window.__spel.stand());
  await druk(5); await page.waitForTimeout(2500); await beelden(2);
  const st1 = await s(() => window.__spel.stand());
  check("R1 = andere verdieping", st0 !== st1, `${st0} → ${st1}`);
  await druk(4); await page.waitForTimeout(2500); await beelden(2);

  // lopen: △ naar beneden, linkerstick lopen, △ terug
  await druk(3);
  await page.waitForFunction(() => window.__spel.loop.aan, null, { timeout: 30000 }).catch(() => {});
  check("△ = de straat op", await s(() => window.__spel.loop.aan));
  await page.waitForTimeout(1600); await beelden(2);
  const pos0 = await s(() => ({ ...window.__spel.loop.pos }));
  await as(1, -1); await beelden(6);
  check("linkerstick zet de looprichting", await s(() => window.__spel.loop.stick.y > 0.9));
  await as(1, 0); await beelden(2);
  const pos1 = await s(() => ({ ...window.__spel.loop.pos }));
  check("linkerstick = lopen", Math.hypot(pos1.x - pos0.x, pos1.z - pos0.z) > 0.05, Math.hypot(pos1.x - pos0.x, pos1.z - pos0.z).toFixed(2) + " m");
  check("stick los = stilstaan", await s(() => window.__spel.loop.stick.x === 0 && window.__spel.loop.stick.y === 0));
  await page.screenshot({ path: `${UIT}/4-lopen.png` });
  await druk(3);
  await page.waitForFunction(() => !window.__spel.loop.aan, null, { timeout: 30000 }).catch(() => {});
  check("△ = terug naar je raam", await s(() => !window.__spel.loop.aan));
  await page.waitForTimeout(1600);

  // alle knoppen weg, ook het nootje bovenin
  check("ook de knop bovenin (geluid) is weg", !(await zichtbaar("#geluidKnop")));
  check("geen enkele knop in beeld tijdens het spelen", (await s(() => [...document.querySelectorAll("#hud .knop, #hud #geluidKnop, #zoom, #stick")].filter((el) => el.getClientRects().length).length)) === 0);
  // Start = het controllermenu met iconen; Start of ○ = dicht
  await druk(9);
  check("Start opent het controllermenu", await zichtbaar("#padMenu"));
  check("controllermenu: alleen iconen, geen tekst", await s(() => document.querySelector("#padLijst").textContent.trim() === "" && document.querySelectorAll("#padLijst button svg").length >= 4));
  check("controllermenu: focus op het eerste icoon", (await s(() => document.querySelector("#padLijst .padFocus")?.dataset.knop)) === "hoger");
  await page.screenshot({ path: `${UIT}/4b-padmenu.png` });
  await druk(9);
  check("Start sluit het controllermenu", !(await zichtbaar("#padMenu")));
  await druk(9);
  for (let i = 0; i < 6 && (await s(() => document.querySelector("#padLijst .padFocus")?.dataset.knop)) !== "geluidKnop"; i++) await druk(15);
  check("→ naar het nootje", (await s(() => document.querySelector("#padLijst .padFocus")?.dataset.knop)) === "geluidKnop");
  await druk(0);
  check("✕ op het nootje opent de geluidsopties", (await zichtbaar("#opties")) && !(await zichtbaar("#padMenu")));
  await druk(1);
  check("○ sluit de geluidsopties", !(await zichtbaar("#opties")));
  await druk(9); await druk(1);
  check("○ sluit het controllermenu", !(await zichtbaar("#padMenu")));

  // het scherm aanraken: de schermknoppen komen terug
  await page.touchscreen.tap(420, 200);
  await beelden(2);
  check("aanraken = schermknoppen terug", !(await pad()) && (await zichtbaar("#vuur")));
  await page.screenshot({ path: `${UIT}/5-aanraken.png` });
  await druk(0);
  check("controller weer gebruiken = knoppen weg", (await pad()) && !(await zichtbaar("#vuur")));

  // einde van de ronde, met de knop Nieuwe versie · bijwerken
  await s(() => { for (const k of document.querySelectorAll(".bijwerk")) k.hidden = false; window.__spel.spel.kogels = 0; window.__spel.kogels.length = 0; });
  await page.waitForSelector("#einde:not([hidden])", { timeout: 30000 });
  await beelden(2);
  check("na een ronde: focus op Nieuwe versie · bijwerken", (await focus()) === "bijwerk", await focus());
  await page.screenshot({ path: `${UIT}/6-einde.png` });
  await druk(13);
  check("↓ naar Volgende ronde", (await focus()) === "volgende", await focus());
  await druk(0);
  check("✕ = terug naar het beginscherm", await zichtbaar("#start"));

  // ---- kooigevecht ----
  await page.goto("http://spel.test/kooi.html");
  await page.waitForSelector("#kies:not([hidden])", { timeout: 180000 });
  await beelden(2);
  await page.evaluate(() => { window.__pad.knoppen = Array(17).fill(0); window.__pad.knoppen[0] = 1; window.__pad.aan = true; dispatchEvent(new Event("gamepadconnected")); });
  await beelden(1); await zet(0, 0);
  await page.waitForFunction(() => !document.querySelector("#hud").hidden, null, { timeout: 60000 }).catch(() => {});
  check("kooi: eerste druk ✕ start het gevecht", await zichtbaar("#hud"));
  check("kooi: schermknoppen weg", !(await zichtbaar("#stoot")));
  await page.waitForFunction(() => window.__kooi.spel.fase === "vecht", null, { timeout: 60000 }).catch(() => {});
  await as(0, 1); await beelden(3);
  check("kooi: linkerstick = bewegen", await s(() => window.__kooi.invoer.x > 0.9));
  await as(0, 0); await beelden(2);
  check("kooi: stick los = stil", await s(() => window.__kooi.invoer.x === 0));
  await zet(4, 1); await beelden(2);
  check("kooi: L1 = blokken", await s(() => window.__kooi.invoer.blok));
  await zet(4, 0); await beelden(2);
  check("kooi: L1 los = niet meer blokken", await s(() => !window.__kooi.invoer.blok));
  await page.screenshot({ path: `${UIT}/7-kooi.png` });

  for (const f of fouten) console.log(f);
  check("geen fouten op de pagina", !fouten.length);
  console.log(`\n${goed} goed, ${fout} fout`);
  await browser.close();
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
