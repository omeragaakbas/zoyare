/*
  Checks the whole site the way a visitor sees it. Run it before every release:

    npx next build && npx next start -p 3055
    npm run check:site                          (http://localhost:3055)
    npm run check:site -- https://zoyare.com    (the live site)
    npm run check:site -- http://localhost:3055 /services/ai-agents    (one page)

  Three screens: an iPhone in WebKit (the engine of Safari), a laptop and a wide screen in Chrome.
  Per page: every visual moves and keeps moving, nothing sticks out of its frame or the screen, the
  content keeps to the 1280px column, no script errors. Once: every internal link and anchor works.
  First time on a machine: npx playwright install webkit
*/
import { chromium, webkit, devices } from "playwright";

const [base = "http://localhost:3055", only] = process.argv.slice(2);
const SCREENS = [
  { name: "iphone", engine: webkit, options: devices["iPhone 15 Pro"] },
  { name: "laptop", engine: chromium, options: { viewport: { width: 1440, height: 900 } } },
  { name: "wide", engine: chromium, options: { viewport: { width: 1950, height: 1000 } } },
];
const VISUALS = ".dg, [data-ui-load], [data-ui]:not([data-ui-load] [data-ui]), .schematic";
const SETTLE = 4000; // long enough for a visual that plays once to have stopped
const faults = [];
const fault = (where, what) => { faults.push(`${where}: ${what}`); console.log(`  FOUT ${where}: ${what}`); };

/* ---------------------------------------------------------------- links */
const html = new Map(), from = new Map(), anchors = [];
const queue = ["/"];
while (queue.length) {
  const path = queue.shift();
  if (html.has(path)) continue;
  const res = await fetch(base + path);
  const isHtml = (res.headers.get("content-type") || "").includes("html");
  const body = isHtml ? await res.text() : (await res.arrayBuffer(), "");
  html.set(path, body);
  if (res.status >= 400) fault(path, `geeft ${res.status}, gelinkt vanaf ${from.get(path)}`);
  for (const [, raw] of body.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const url = raw.replace(/&amp;/g, "&").replace("https://zoyare.com", "");
    if (!url || url.startsWith("//") || url.startsWith("/_vercel") || /^(https?:|mailto:|data:|tel:)/.test(url)) continue;
    const [target, id] = (/^[/#]/.test(url) ? url : `/${url}`).split("#");
    if (id) anchors.push([path, target || path, id]);
    if (target && !html.has(target)) { if (!from.has(target)) from.set(target, path); queue.push(target); }
  }
}
for (const [path, target, id] of anchors) if (html.get(target) && !html.get(target).includes(`id="${id}"`)) fault(path, `anker ${target}#${id} bestaat niet`);
console.log(`${html.size} adressen nagelopen`);

/* ---------------------------------------------------------------- pages */
const pages = only ? [only] : [...html].filter(([p, body]) => body && !p.includes("?") && !/^\/(blog|portfolio)\/./.test(p)).map(([p]) => p);
// One blog post and every project: the posts share one layout.
if (!only) pages.push(...[...html.keys()].filter((p) => /^\/portfolio\/./.test(p)), ...[...html.keys()].filter((p) => /^\/blog\/./.test(p)).slice(0, 1));

for (const screen of SCREENS) {
  const browser = await screen.engine.launch(screen.engine === chromium ? { channel: "chrome" } : {});
  const context = await browser.newContext({ ...screen.options, reducedMotion: "no-preference" });
  for (const path of pages) {
    const where = `${screen.name} ${path}`;
    const page = await context.newPage();
    // Vercel's own scripts exist only on Vercel.
    page.on("pageerror", (e) => fault(where, `scriptfout: ${e.message.slice(0, 160)}`));
    await page.goto(base + path, { waitUntil: "load" });
    await page.waitForTimeout(1500);

    const layout = await page.evaluate(() => {
      const out = [];
      const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      if (wide > 1) out.push(`loopt ${wide}px buiten het scherm`);
      for (const el of document.querySelectorAll("main h1, main h2, main p, main .panel, main .card, main .frame, main .schematic")) {
        const w = el.getBoundingClientRect().width;
        if (w > 1290) { out.push(`breder dan de kolom (${Math.round(w)}px): ${el.className.baseVal ?? el.className ?? el.tagName}`.slice(0, 120)); break; }
      }
      return out;
    });
    layout.forEach((l) => fault(where, l));

    const visuals = await page.locator(VISUALS).elementHandles();
    let seen = 0;
    for (const v of visuals) {
      if (!(await v.isVisible())) continue;
      seen++;
      await v.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.waitForTimeout(SETTLE);
      const r = await v.evaluate(async (el) => {
        const look = () => el.innerHTML + [...el.querySelectorAll("*")].slice(0, 400).map((x) => { const c = getComputedStyle(x); return c.opacity + c.transform + c.strokeDashoffset; }).join();
        const first = look();
        let moves = false;
        for (let i = 0; i < 24 && !moves; i++) { await new Promise((r) => setTimeout(r, 250)); moves = look() !== first; }
        const name = el.dataset.uiLoad || el.dataset.ui || el.dataset.diagram || (el.matches(".dg") ? "schema" : "projectschema");
        const box = el.getBoundingClientRect();
        const inside = (b) => b.left >= box.left - 2 && b.right <= box.right + 2 && b.top >= box.top - 2 && b.bottom <= box.bottom + 2;
        // A node of a diagram that leaves its frame or whose logo is wider than its 2:1 slot was stretched.
        const nodes = [...el.querySelectorAll(".dg-node")].map((n) => ({ n, r: n.getBoundingClientRect(), icon: n.querySelector(":scope > .dg-ic")?.getBoundingClientRect(), text: n.textContent.trim() || n.dataset.id }));
        const bad = nodes.filter(({ n, r, icon }) => !inside(r) || [...n.querySelectorAll("span, b, p, small")].some((x) => x.textContent.trim() && x.offsetWidth && !inside(x.getBoundingClientRect())) || (icon && icon.width > icon.height * 2.2)).map((n) => n.text.replace(/\s+/g, " "));
        return { name, moves, bad };
      });
      if (!r.moves) fault(where, `visual "${r.name}" staat stil`);
      if (r.bad.length) fault(where, `vakje uitgerekt of buiten beeld in "${r.name}": ${r.bad.join(", ")}`);
    }
    console.log(`${where}: ${seen} visuals`);
    await page.close();
  }
  await browser.close();
}
console.log(faults.length ? `\n${faults.length} fout(en):\n- ${faults.join("\n- ")}` : "\nAlles in orde.");
process.exit(faults.length ? 1 : 0);
