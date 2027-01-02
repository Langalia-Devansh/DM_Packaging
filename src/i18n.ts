import { APP_TEXT } from "./translations";
import { EXTRA_TEXT } from "./translations-extra";
import { WORKFLOW_TEXT } from "./translations-workflows";

export type Language = "gu" | "hi" | "en";
const catalog: Record<string, {gu?: string; hi: string; en: string}> = { ...APP_TEXT, ...EXTRA_TEXT, ...WORKFLOW_TEXT };
const englishPhrases = Object.keys(EXTRA_TEXT).filter(key => EXTRA_TEXT[key].gu).sort((a, b) => b.length - a.length);
const englishPattern = new RegExp("\\b(?:" + englishPhrases.map(key => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![A-Za-z])", "g");
export function getLanguage(): Language {
  try {
    const value = localStorage.getItem("dmp_language");
    return value === "en" || value === "hi" ? value : "gu";
  } catch { return "gu"; }
}
export function setLanguage(value: string) {
  const lang = value === "en" || value === "hi" ? value : "gu";
  try { localStorage.setItem("dmp_language", lang); } catch { /* Storage may be disabled. */ }
  document.documentElement.lang = lang;
  translateDOM(document.body, lang);
  window.dispatchEvent(new Event("dm-language"));
}
export function translate(text: string, lang = getLanguage()): string {
  const entry = catalog[text.trim()];
  if (entry) return text.replace(text.trim(), lang === "gu" ? (entry.gu ?? text.trim()) : (entry[lang] ?? text.trim()));
  if (lang === "gu") return text.replace(englishPattern, phrase => catalog[phrase].gu ?? phrase);
  // Translate complete Gujarati phrases within numeric summaries, never partial words.
  const source = lang === "hi" ? text.replace(englishPattern, phrase => catalog[phrase].hi) : text;
  return source.replace(/[\u0A80-\u0AFF]+(?:[ \t]+[\u0A80-\u0AFF]+)*/g,
    phrase => catalog[phrase]?.[lang] ?? phrase);
}
const originals = new WeakMap<Node, { source: string; rendered: string }>();
const attributes = new WeakMap<Element, Map<string, { source: string; rendered: string }>>();
export function translateDOM(root: Node, lang = getLanguage()) {
  document.documentElement.lang = lang;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    if (node.parentElement?.closest("script,style,[translate=no],input,textarea,#shopBrand")) continue;
    const current = node.nodeValue ?? "";
    const saved = originals.get(node);
    const source = saved && current === saved.rendered ? saved.source : current;
    const rendered = translate(source, lang);
    if (current !== rendered) node.nodeValue = rendered;
    originals.set(node, { source, rendered });
  }
  if ("querySelectorAll" in root) {
    const scope = root as ParentNode;
    scope.querySelectorAll("[placeholder],[title],[aria-label]").forEach(el => {
      if (el.closest("[translate=no]")) return;
      const saved = attributes.get(el) ?? new Map();
      for (const key of ["placeholder", "title", "aria-label"]) {
        const current = el.getAttribute(key);
        if (current === null) continue;
        const prior = saved.get(key);
        const source = prior && prior.rendered === current ? prior.source : current;
        const rendered = translate(source, lang);
        if (current !== rendered) el.setAttribute(key, rendered);
        saved.set(key, {source, rendered});
      }
      attributes.set(el, saved);
    });
    const select = scope.querySelector<HTMLSelectElement>("#languageSelect");
    if (select) select.value = lang;
  }
}
export function observeTranslations(root: Node) {
  const observer = new MutationObserver(() => {
    translateDOM(root);
    observer.takeRecords();
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["placeholder", "title", "aria-label"] });
  return observer;
}
