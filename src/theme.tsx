import { useEffect, useState } from "react";
import { translate as t } from "./i18n";
type Theme = "default" | "light" | "dark";
const preference = () => {
  try { const value=localStorage.getItem("dmp_theme"); return value==="light"||value==="dark"?value:"default"; } catch { return "default"; }
};
const systemTheme = matchMedia("(prefers-color-scheme: dark)");
function apply(theme: Theme, dark = systemTheme.matches) {
  document.documentElement.dataset.theme=theme;
  document.documentElement.dataset.color=theme==="default"?(dark?"dark":"light"):theme;
}
apply(preference());
export function ThemeSelect() {
  const [theme,setTheme]=useState<Theme>(preference);
  const [,refresh]=useState(0);
  useEffect(()=>{
    const update=(event: MediaQueryListEvent)=>apply(preference(),event.matches);
    const sync=()=>{setTheme(preference());apply(preference());};
    const language=()=>refresh(v=>v+1);
    systemTheme.addEventListener("change",update);
    window.addEventListener("dm-theme",sync);
    window.addEventListener("dm-language",language);
    return ()=>{systemTheme.removeEventListener("change",update);window.removeEventListener("dm-theme",sync);window.removeEventListener("dm-language",language);};
  },[]);
  return <label className="theme-control" translate="no"><span>{t("Appearance")}</span>
    <select aria-label={t("Appearance")} value={theme} onChange={event=>{
      const value=event.target.value as Theme;setTheme(value);
      try{localStorage.setItem("dmp_theme",value);}catch{/* Private browsing may disable storage. */}
      apply(value);window.dispatchEvent(new Event("dm-theme"));
    }}><option value="default">{t("Default (system)")}</option><option value="light">{t("White")}</option><option value="dark">{t("Dark")}</option></select>
  </label>;
}
