import { memo } from "react";
import { ThemeSelect } from "./theme";
import { handlers } from "./workflows";
import { HomeScreen } from "./screens/HomeScreen";
import { SaleScreen } from "./screens/SaleScreen";
import { StockScreen } from "./screens/StockScreen";
import { CustomersScreen } from "./screens/CustomersScreen";
import { ArtisanScreen } from "./screens/ArtisanScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { ReportsScreen } from "./screens/ReportsScreen";
const sections = [
  ["home","ડેશબોર્ડ","આજનું વેચાણ અને કુલ બાકી જુઓ","M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
  ["sale","વેચાણ / બિલ","બિલ બનાવો અને પેમેન્ટ નોંધો","M5 3h14v18l-3-2-4 2-4-2-3 2z M9 8h6M9 12h4"],
  ["stock","સ્ટોક","વસ્તુ શોધો, ઉમેરો કે ભાવ બદલો","M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5M12 12v10M8 4.3l9 5"],
  ["customers","ગ્રાહકો","બાકી રકમ જુઓ અને જમા નોંધો","M15 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M3 21a8 7 0 0 1 16 0M18 5q5 3 0 6M19 14q3 1 3 5"],
  ["history","જૂનાં બિલ","બિલ શોધો અને ફરી પ્રિન્ટ કરો","M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1"],
  ["labels","બારકોડ અને ભાવપત્રક","સ્ટીકર અથવા ભાવપત્રક છાપો","M3 5v14M7 5v10M10 5v14M14 5v10M17 5v14M21 5v14"],
  ["artisan","કામ / કારીગર","કામ, માલ અને મજૂરીનો હિસાબ","M3 7h18v13H3zM8 7V4h8v3M3 12h18M10 12v2h4v-2"],
  ["reports","રિપોર્ટ","વેચાણ, નફો અને ડેટા બેકઅપ","M3 3v18h18M8 16v-5M13 16V5M18 16V8"],
  ["settings","દુકાન સેટિંગ્સ","દુકાનની વિગતો અને પાસવર્ડ","M3 6h5m4 0h9M3 12h11m4 0h3M3 18h4m4 0h10M8 4h4v4H8zM14 10h4v4h-4zM7 16h4v4H7z"]
];
function icon(path: string) {
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>;
}
export const ShopScreens = memo(function ShopScreens() {
  return (
    <div id={"app"}>
      <header className={"top"}>
        <ThemeSelect />
        <button
          className={"logout-btn"}
          data-action={"logout()"}
          onClick={() => {
            handlers.logout();
          }}
        >
          {"લૉગ આઉટ ↗"}
        </button>
        <select
          id={"languageSelect"}
          className={"language-select"}
          aria-label={"Language"}
          onChange={(event) => {
            handlers.setAppLanguage(event.currentTarget.value);
          }}
        >
          <option value={"gu"}>{"ગુજરાતી"}</option>
          <option value={"hi"}>{"हिन्दी"}</option>
          <option value={"en"}>{"English"}</option>
        </select>
        <div className={"top-brand-row"}>
          <img
            className={"dm-logo"}
            src={"/logo.webp"}
            alt={"DM PACKAGING Logo"}
          />
          <div>
            <div className={"brand"} id={"shopBrand"}>
              {"DM PACKAGING"}
            </div>
          </div>
        </div>
        <span id={"who"} className={"pill"}></span>
      </header>
      <main className={"wrap"}>
        <nav className="nav" id="nav">
          <button className="active" data-tab="sections">{icon("M10 5l-7 7 7 7M3 12h18")}વિભાગો</button>
          {sections.filter(([id]) => !["history","labels"].includes(id)).map(([id,label,,path]) =>
            <button key={id} data-tab={id} className={["settings","reports","artisan"].includes(id) ? "ownerOnly" : ""}>{icon(path)}{label}</button>
          )}
        </nav>
        <section id="sections" className="tab">
          <h2>વિભાગ પસંદ કરો</h2>
          <div className="section-choices">
            {sections.map(([id,label,description,path]) => {
              const tab = id === "history" ? "sale" : id === "labels" ? "stock" : id;
              return <button key={id} data-section={id} data-target={tab} className="secondary" onClick={() => {
                handlers.showTab(id === "history" ? id : tab, id === "labels" || id === "stock" ? "all" : undefined);
                if (id === "history") document.getElementById("salesHistoryFilter")?.focus();
              }}>
                <span className="section-icon">{icon(path)}</span>
                <span><strong>{label}</strong><small>{description}</small></span>
                <span aria-hidden="true">›</span>
              </button>;
            })}
          </div>
        </section>
        <HomeScreen />
        <SaleScreen />
        <StockScreen />
        <CustomersScreen />
        <ArtisanScreen />
        <SettingsScreen />
        <ReportsScreen />
        <div className={"foot"}>{"DM PACKAGING · Inventory Management"}</div>
      </main>
    </div>
  );
});
