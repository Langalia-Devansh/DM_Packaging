import { handlers } from "../workflows";
export function SaleScreen() {
  return (
    <section id={"sale"} className={"tab hidden"}>
      <div className="billing-switch">
        <button id="newBillTab" aria-controls="newBillPanel" onClick={() => handlers.showTab("sale")}>નવું બિલ</button>
        <button id="pastBillsTab" aria-controls="salesHistoryPanel" onClick={() => handlers.showTab("history")}>જૂનાં બિલ</button>
      </div>
      <div id="newBillPanel">
        <div className="panel bill-entry">
        <div className="bill-top">
          <h3>ગ્રાહક</h3>
          <button className="secondary payment-jump" onClick={() => document.getElementById("billPayment")?.scrollIntoView()}>ચુકવણી ↓</button>
        </div>
        <div className="field customer-entry">
          <details className="saved-customers"><summary>સેવ કરેલા ગ્રાહકમાંથી પસંદ કરો</summary>
          <select
            id={"saleCustomerSelect"}
            onChange={(event) => {
              handlers.selectSaleCustomer(event.currentTarget.value);
            }}
          >
            <option value={""}>{"-- ગ્રાહક પસંદ કરો --"}</option>
          </select>
          </details>
          <input
            id={"sCustomer"} aria-label="ગ્રાહકનું નામ / મોબાઇલ / સરનામું શોધો"
            placeholder={"નામ અથવા મોબાઇલ"}
            autoComplete={"off"}
            onInput={() => {
              handlers.showCustomerMatches();
            }}
          />
          <div
            id={"saleCustomerMatches"}
            className={"suggest-box"}
            style={{ display: "none", position: "static", marginTop: "4px" }}
          ></div>
          <div className={"actions"}>
            <button
              type={"button"}
              className={"secondary"}
              data-action={"openQuickCustomerForm()"}
              onClick={() => {
                handlers.openQuickCustomerForm();
              }}
            >
              {"＋ નવો ગ્રાહક ઉમેરો"}
            </button>
            <button
              type={"button"}
              className={"secondary"}
              data-action={"clearSaleCustomer()"}
              onClick={() => {
                handlers.clearSaleCustomer();
              }}
            >
              {"ગ્રાહક સાફ કરો"}
            </button>
          </div>
          <div id={"saleCustomerSelected"} className={"small"}></div>
          <details id="collectionDetails"><summary>માલ કોના મારફતે લેવામાં આવ્યો?</summary>
            <input
              id={"sCollectedBy"}
              placeholder={"સ્ટાફનું નામ / સગાનું નામ / કુરિયરનું નામ લખો"}
            />
            <div className={"small"}>
              {"ઉદાહરણ: રમેશભાઈ (સ્ટાફ), ગ્રાહકના ભાઈ, ABC Courier"}
            </div>
          </details>
        </div>
        <label className="field">મોબાઇલ<input id="sPhone" type="tel" autoComplete="off" /></label>
        <input id={"sAddress"} type={"hidden"} />
        <input id={"sVillage"} type={"hidden"} />
        <input id={"sTaluka"} type={"hidden"} />
        <input id={"sDistrict"} type={"hidden"} />
        <div className={"field"}>
          <h3 className="form-divider">બિલની વસ્તુઓ</h3>
          <div id={"saleEntry"}></div>
          <button
            type={"button"}
            data-action={"commitSaleItem()"}
            onClick={() => {
              handlers.commitSaleItem();
            }}
          >
            {"＋ આ વસ્તુ બિલમાં ઉમેરો"}
          </button>
          <div id={"saleItems"} style={{ marginTop: "12px" }}></div>
          <div
            id={"saleSummary"}
            className={"notice"}
            style={{ marginTop: "10px" }}
          >
            {"MRP મુજબ કુલ: ₹0 · ગ્રાહકને કુલ ડિસ્કાઉન્ટ: ₹0 · ચૂકવવાની રકમ: ₹0"}
          </div>
        </div>
        </div>
        <div className="panel" id="billPayment">
          <h3>ચુકવણીની વિગતો</h3>
          <details id="billAdjustments"><summary>ડિસ્કાઉન્ટ અને અગાઉની બાકી</summary>
          <div className="field"><label>{"ખાસ ડિસ્કાઉન્ટ (આખા બિલ પર)"}</label>
          <div className={"row"}>
            <select
              id={"sSpecialDiscountMode"}
              onChange={() => {
                handlers.calcSaleTotal();
              }}
            >
              <option value={"percent"}>{"ટકાવારી (%)"}</option>
              <option value={"rupees"}>{"રૂપિયા (₹)"}</option>
            </select>
            <input
              id={"sSpecialDiscountValue"}
              type={"number"}
              min={"0"}
              step={"0.01"}
              placeholder={"ડિસ્કાઉન્ટ લખો"}
              onInput={() => {
                handlers.calcSaleTotal();
              }}
            />
          </div>
          <div id={"sSpecialDiscountPreview"} className={"small"}>
            {"ખાસ ડિસ્કાઉન્ટ: ₹0"}
          </div>
        </div>
        <div className={"field"}>
          <label>{"અગાઉની બાકી રકમ (₹) — જાતે દાખલ કરો"}</label>
          <input
            id={"sPreviousDue"}
            type={"number"}
            min={"0"}
            step={"0.01"}
            placeholder={"જૂના હિસાબની બાકી રકમ લખો"}
            onInput={() => {
              handlers.calcSaleTotal();
            }}
          />
          <div className={"small"}>
            {"આ એપ શરૂ કરતાં પહેલાંની ગ્રાહક પાસેથી લેવાની બાકી રકમ અહીં લખો."}
          </div>
        </div>
          </details>
          <div className="payment-grid">
        <div className={"field"}>
          <label>{"કુલ બિલ રકમ (₹)"}</label>
          <input id={"sTotal"} readOnly />
        </div>
        <div className={"field"}>
          <label>{"રોકડ (₹)"}</label>
          <input
            id={"sCashPaid"}
            type={"number"}
            min={"0"}
            step={"0.01"}
            inputMode="decimal"
            onInput={() => {
              handlers.syncSalePayment();
            }}
          />
        </div>
        <div className={"field"}>
          <label>{"ઓનલાઈન (₹)"}</label>
          <input
            id={"sOnlinePaid"}
            type={"number"}
            min={"0"}
            step={"0.01"}
            inputMode="decimal"
            onInput={() => {
              handlers.syncSalePayment();
            }}
          />
        </div>
        <div className={"field"}>
          <label>{"ઓનલાઈન પેમેન્ટ માધ્યમ"}</label>
          <select id={"sOnlineMode"}>
            <option value={"UPI"}>{"UPI (સામાન્ય)"}</option>
            <option value={"PhonePe"}>{"PhonePe"}</option>
            <option value={"Google Pay"}>{"Google Pay"}</option>
            <option value={"Paytm"}>{"Paytm"}</option>
            <option value={"Bank Transfer"}>{"Bank Transfer"}</option>
            <option value={"Other"}>{"અન્ય"}</option>
          </select>
        </div>
        <div className={"field"}>
          <label>{"કુલ આજે મળેલ પેમેન્ટ (₹)"}</label>
          <input id={"sPaid"} type={"number"} readOnly />
        </div>
          </div>
        <div id={"saleDuePreview"} className={"notice"}>
          {"બાકી રકમ: ₹0"}
        </div>
        <div className={"actions"}>
          <button
            style={{ width: "100%" }}
            data-action={"saveSale('ask')"}
            onClick={() => {
              handlers.saveSale("ask");
            }}
          >
            {"બિલ સેવ કરો"}
          </button>
        </div>
      </div>
      </div>
      <div className="panel hidden" id="salesHistoryPanel">
        <div className={"field"}>
          <input
            id={"salesHistoryFilter"} type="search" aria-label="બિલ શોધો"
            placeholder={"બિલ નંબર, ગ્રાહકનું નામ અથવા મોબાઇલ શોધો..."}
            onInput={() => {
              handlers.renderSalesHistory();
            }}
          />
        </div>
        <div id={"salesHistoryList"}></div>
      </div>
    </section>
  );
}
