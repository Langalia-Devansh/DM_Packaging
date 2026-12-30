import { handlers } from "../workflows";

export function StockScreen() {
  return (
    <section id={"stock"} className={"tab hidden"}>
      <div className={"panel"} style={{ padding: "12px" }}>
        <h3 style={{ margin: "4px 0 12px" }}>{"સ્ટોક મેનેજમેન્ટ"}</h3>
        <div className={"actions stock-subnav"}>
          <button
            type={"button"}
            data-action={"showStockPanel('update')"}
            onClick={() => {
              handlers.showStockPanel("update");
            }}
          >
            {"સ્ટોક શોધો"}
          </button>
          <button
            type={"button"}
            className={"secondary"}
            data-action={"showStockPanel('add')"}
            onClick={() => {
              handlers.showStockPanel("add");
            }}
          >
            {"સ્ટોક ઉમેરો"}
          </button>
          <button
            type={"button"}
            className={"secondary"}
            data-action={"showStockPanel('all')"}
            onClick={() => {
              handlers.showStockPanel("all");
            }}
          >
            {"યાદી અને પ્રિન્ટ"}
          </button>
          <button className="secondary" onClick={() => handlers.showStockPanel("alerts")}>સ્ટોક ચેતવણી</button>
        </div>
      </div>
      <section className="panel hidden" id="stockAlertsPanel">
        <h3>સ્ટોક ચેતવણી</h3>
        <label className="field">ઓછા સ્ટોકની મર્યાદા<input id="stockAlertLimit" type="number" min="0" step="any" required defaultValue="5" onInput={() => handlers.renderStockAlerts()}/></label>
        <h4>સ્ટોક પૂરો થયો</h4><div id="stockEmpty"></div>
        <h4>ઓછો સ્ટોક</h4><div id="stockLow"></div>
      </section>
      <div id={"stockUpdatePanel"} className={"panel stock-subpanel"}>
        <h3>{"વસ્તુ શોધો / સ્ટોક અને ભાવ અપડેટ કરો"}</h3>
        <div className={"notice"}>
          {
            "બારકોડ નંબર, વસ્તુનું નામ અથવા સાઇઝ લખીને શોધી શકો છો. મળેલી વસ્તુ પસંદ કરીને સ્ટોક અને ભાવ અપડેટ કરો."
          }
        </div>
        <div className={"field"}>
          <label>{"બારકોડ / વસ્તુનું નામ / સાઇઝ"}</label>
          <input
            id={"barcodeLookup"} onInput={() => handlers.renderStockPicker()}
            placeholder={"બારકોડ, વસ્તુનું નામ અથવા સાઇઝ લખો"}
            autoComplete={"off"}
          />
        </div>
        <button
          className={"secondary"}
          data-action={"lookupBarcode()"}
          onClick={() => {
            handlers.lookupBarcode();
          }}
        >
          {"વસ્તુ શોધો"}
        </button>
        <label className="field">વસ્તુ પસંદ કરો
          <select id="stockPicker" onChange={event => {
            if(event.currentTarget.value) handlers.showStockEditForm(event.currentTarget.value);
          }}><option value="">વસ્તુ પસંદ કરો</option></select>
        </label>
        <div id={"barcodeResult"}></div>
      </div>
      <div
        id={"stockAddPanel"}
        className={"panel stock-subpanel hidden stock-entry-panel"}
      >
        <h3 style={{ marginTop: "18px" }}>{"નવી સાઇઝ / સ્ટોક ઉમેરો"}</h3>
        <div className={"field"}>
          <label>{"વસ્તુનું નામ"}</label>
          <input id={"stockCustom"} placeholder={"તમારી વસ્તુનું નામ લખો"} />
        </div>
        <div className={"field"}>
          <label>{"સાઇઝ / વેરિઅન્ટ"}</label>
          <input
            id={"stockSize"}
            placeholder={"ઉદાહરણ: 6×8 inch, 10×14 inch, 500 gm અથવા પેકેટ"}
          />
        </div>
        <div className={"row"}>
          <div className={"field"}>
            <label>{"જથ્થો (સ્ટોક ન હોય તો ખાલી અથવા 0 રાખો)"}</label>
            <input
              id={"stockAdd"}
              type={"number"}
              min={"0"}
              placeholder={"સ્ટોક ન હોય તો 0 રાખો"}
            />
          </div>
          <div className={"field"}>
            <label>{"એકમ"}</label>
            <select id={"stockUnit"}>
              <option value={"નંગ"}>{"નંગ"}</option>
              <option value={"પેકેટ"}>{"પેકેટ"}</option>
              <option value={"બંડલ"}>{"બંડલ"}</option>
              <option value={"રોલ"}>{"રોલ"}</option>
              <option value={"કિલો"}>{"કિલો"}</option>
              <option value={"ગ્રામ"}>{"ગ્રામ"}</option>
              <option value={"ડઝન"}>{"ડઝન"}</option>
            </select>
          </div>
        </div>
        <div className={"field"}>
          <label>{"સ્ટોક લોકેશન / ક્યાં રાખ્યો છે"}</label>
          <input
            id={"stockLocation"}
            placeholder={"ઉદાહરણ: Box No. 1, Rack No. 2"}
          />
        </div>
        <div className={"row"}>
          <div className={"field ownerOnly"} id={"buyPriceField"}>
            <label>{"ખરીદ કિંમત (₹ / એકમ) · ફક્ત Owner"}</label>
            <input
              id={"stockBuy"}
              type={"number"}
              min={"0"}
              step={"0.01"}
              placeholder={"ખરીદ કિંમત"}
            />
          </div>
          <div className={"field"}>
            <label>{"MRP / નિયમિત ભાવ (₹ / એકમ)"}</label>
            <input
              id={"stockSell"}
              type={"number"}
              min={"0"}
              step={"0.01"}
              placeholder={"વેચાણ કિંમત"}
            />
          </div>
        </div>
        <button
          data-action={"addStock()"}
          onClick={() => {
            handlers.addStock();
          }}
        >
          {"સ્ટોક અને ભાવ સેવ કરો"}
        </button>
      </div>
      <div id={"stockAllPanel"} className={"panel stock-subpanel hidden"}>
        <h3>{"બધો સ્ટોક એક જ જગ્યાએ"}</h3>
        <div className={"field"}>
          <label>{"સ્ટોક યાદીમાં શોધો"}</label>
          <input
            id={"stockFilter"}
            placeholder={"વસ્તુ અથવા સાઇઝ લખો..."}
            onInput={() => {
              handlers.renderStockList();
            }}
          />
        </div>
        <div className={"actions"}>
          <button
            className={"secondary"}
            data-action={"resetStickerSheet()"}
            onClick={() => {
              handlers.resetStickerSheet();
            }}
          >
            {"નવી A4 સ્ટીકર શીટ શરૂ કરો"}
          </button>
          <button
            className={"secondary"}
            data-action={"printReportPDF('stock')"}
            onClick={() => {
              handlers.printReportPDF("stock");
            }}
          >
            {"સ્ટોક PDF / પ્રિન્ટ"}
          </button>
        </div>
        <div
          className={"panel"}
          style={{ margin: "12px 0", background: "var(--surface-soft)" }}
        >
          <h3 style={{ marginBottom: "8px" }}>{"સ્ટોક ભાવપત્રક"}</h3>
          <div className={"field"}>
            <label>{"વિભાગ / વસ્તુ પસંદ કરો"}</label>
            <select id={"stockPriceListCategory"} onChange={() => handlers.renderStockPriceList()}>
              <option value={""}>{"બધો સ્ટોક"}</option>
            </select>
          </div>
          <div id="stockPriceRows" className="stock-price-rows"></div>
          <button
            type={"button"}
            data-action={"printEmployeePriceList()"}
            onClick={() => {
              handlers.printEmployeePriceList();
            }}
          >
            {"ભાવપત્રક PDF / પ્રિન્ટ કરો"}
          </button>
          <div className={"small"} style={{ marginTop: "7px" }}>
            {"આ ભાવપત્રકમાં માત્ર વેચાણ ભાવ રહેશે. ખરીદી ભાવ દર્શાવવામાં આવશે નહીં."}
          </div>
        </div>
        <div
          id={"stockFolders"}
          className={"actions"}
          style={{ margin: "12px 0", gap: "7px" }}
        ></div>
        <div id={"stockTotals"} className={"notice"}></div>
        <div className={"notice"}>
          {
            "વસ્તુના નામ પ્રમાણે અલગ ફોલ્ડર બનાવવામાં આવે છે. ફોલ્ડર પસંદ કરીને તે વસ્તુની બધી સાઇઝનો સ્ટોક જોઈ શકો છો."
          }
        </div>
        <div id={"stockEditPanel"}></div>
        <div id={"stockList"}></div>
      </div>
    </section>
  );
}
