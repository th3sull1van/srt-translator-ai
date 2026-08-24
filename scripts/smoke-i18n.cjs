// Smoke test for i18n: loads each page with locale set in localStorage,
// asserts that key strings render in the chosen language and don't leak
// strings from the other language.
const fs = require("node:fs");
const { chromium } = require("playwright-core");

let executablePath;
for (const c of [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
]) {
  try { fs.accessSync(c); executablePath = c; break; } catch {}
}
if (!executablePath) {
  console.error("chrome.exe not found");
  process.exit(2);
}

const PAGES = {
  en: [
    {
      url: "http://localhost:3007/",
      mustContain: ["Projects", "Configure providers", "Import", "Recent"],
      mustNotContain: ["Projetos", "Importar", "Recentes", "Configurar providers", "Importe um .srt", "Nenhum projeto"],
    },
    {
      url: "http://localhost:3007/settings",
      mustContain: ["Settings", "Add provider", "Base URL", "API key"],
      mustNotContain: ["Configurações", "Adicionar provider", "URL base", "Providers cadastrados", "1 provider cadastrado"],
    },
  ],
  "pt-BR": [
    {
      url: "http://localhost:3007/",
      mustContain: ["Projetos", "Configurar provedores", "Importar", "Recentes"],
      mustNotContain: ["Projects", "Import", "Recent", "Configure providers", "Import an .srt", "No projects yet"],
    },
    {
      url: "http://localhost:3007/settings",
      mustContain: ["Configurações", "Adicionar provedor", "URL base", "API key"],
      mustNotContain: ["Settings", "Add provider", "Base URL"],
    },
  ],
};

(async () => {
  const browser = await chromium.launch({ executablePath, headless: true });
  let failures = 0;

  for (const locale of Object.keys(PAGES)) {
    const ctx = await browser.newContext();
    await ctx.addInitScript((loc) => {
      try { localStorage.setItem("locale", loc); } catch {}
    }, locale);
    const page = await ctx.newPage();
    // Make sure cache from previous context doesn't leak
    await ctx.clearCookies();

    for (const p of PAGES[locale]) {
      await page.goto(p.url, { waitUntil: "networkidle" });
      if (p.waitFor) {
        try { await page.waitForSelector(p.waitFor, { timeout: 5000 }); } catch {}
      }
      // Give the I18nProvider's useEffect a tick to read localStorage and re-render
      await page.waitForTimeout(300);
      const stored = await page.evaluate(() => localStorage.getItem("locale"));
      const text = await page.evaluate(() => document.body.innerText);
      if (stored !== locale) {
        console.error(`WARN [${locale}] ${p.url}: localStorage=${stored}`);
      }
      console.log(`DEBUG [${locale}] ${p.url} stored=${stored} head=${text.split("\n").slice(0, 12).join(" | ")}`);
      for (const s of p.mustNotContain) {
        // Use word-boundary check to avoid "Import" matching "Importe" / "Recent" matching "Recentes"
        const re = new RegExp(`\\b${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        if (re.test(text)) {
          const match = text.split("\n").find((l) => re.test(l));
          console.error(`DEBUG [${locale}] ${p.url} matched "${s}" in: ${match}`);
        }
      }
      for (const s of p.mustContain) {
        if (!text.includes(s)) { console.error(`FAIL [${locale}] ${p.url}: missing "${s}"`); failures++; }
      }
      for (const s of p.mustNotContain) {
        // Use word-boundary check to avoid "Import" matching "Importe" / "Recent" matching "Recentes"
        const re = new RegExp(`\\b${s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        if (re.test(text)) { console.error(`FAIL [${locale}] ${p.url}: leaked "${s}"`); failures++; }
      }
      console.log(`OK   [${locale}] ${p.url}`);
    }

    await ctx.close();
  }

  await browser.close();
  if (failures > 0) {
    console.error(`\n${failures} assertion(s) failed`);
    process.exit(1);
  }
  console.log("\nAll i18n assertions passed.");
})();
