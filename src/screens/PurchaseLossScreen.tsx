import { handlers } from "../workflows";
export function PurchaseLossScreen() {
  return (
    <section id={"purchaseLoss"} className={"tab hidden"}>
      <div className={"panel"}>
        <h3>{"ખરીદીમાં માલ ઓછો આવે તો નોંધો"}</h3>
        <div className={"notice"}>
          {
            "વેપારીની વિગતો સાથે ખરીદી નોંધો. મળેલો જથ્થો સ્ટોકમાં આપમેળે ઉમેરાશે; ઓછો આવેલો જથ્થો અને તેની કિંમત Loss તરીકે ગણાશે."
          }
        </div>
        <div className={"field"}>
          <label>{"સપ્લાયર / વેપારીનું નામ"}</label>
          <input id={"lossSupplier"} placeholder={"વેપારીનું નામ"} />
        </div>
        <div className={"row"}>
          <div className={"field"}>
            <label>{"વેપારીનો મોબાઇલ નંબર"}</label>
            <input
              id={"lossSupplierPhone"}
              inputMode={"tel"}
              placeholder={"મોબાઇલ નંબર"}
            />
          </div>
          <div className={"field"}>
            <label>{"વેપારીનું સરનામું"}</label>
            <input id={"lossSupplierAddress"} placeholder={"સરનામું"} />
          </div>
        </div>
        <div className={"row"}>
          <div className={"field"}>
            <label>{"બિલ / ઇન્વોઇસ નંબર"}</label>
            <input id={"lossInvoice"} placeholder={"બિલ નંબર"} />
          </div>
          <div className={"field"}>
            <label>{"ખરીદી તારીખ"}</label>
            <input id={"lossDate"} type={"date"} />
          </div>
        </div>
        <div className={"field"}>
          <label>{"વસ્તુનું નામ"}</label>
          <input id={"lossProduct"} placeholder={"ઉદાહરણ: BOPP Bag"} />
        </div>
        <div className={"field"}>
          <label>{"સાઇઝ"}</label>
          <input id={"lossSize"} placeholder={"ઉદાહરણ: 6×8 inch"} />
        </div>
        <div className={"mini-grid"}>
          <div className={"field"}>
            <label>{"મંગાવેલો જથ્થો"}</label>
            <input
              id={"lossOrdered"}
              type={"number"}
              min={"0"}
              step={"0.01"}
              placeholder={"જથ્થો"}
            />
          </div>
          <div className={"field"}>
            <label>{"મળેલો જથ્થો"}</label>
            <input
              id={"lossReceived"}
              type={"number"}
              min={"0"}
              step={"0.01"}
              placeholder={"જથ્થો"}
            />
          </div>
        </div>
        <div className={"row"}>
          <div className={"field"}>
            <label>{"ખરીદ ભાવ (₹ / એકમ)"}</label>
            <input
              id={"lossRate"}
              type={"number"}
              min={"0"}
              step={"0.01"}
              placeholder={"દર"}
            />
          </div>
          <div className={"field"}>
            <label>{"એકમ"}</label>
            <select id={"lossUnit"}>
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
        <div className={"compact-extra"}>
          <b>{"ખરીદીના દસ્તાવેજના ફોટા (વૈકલ્પિક)"}</b>
          <div className={"field"}>
            <label>{"ખરીદીના બિલનો ફોટો"}</label>
            <input
              id={"lossBillPhoto"}
              type={"file"}
              accept={"image/*"}
              onChange={(event) => {
                handlers.attachPurchasePhoto("billPhoto", event.currentTarget);
              }}
            />
          </div>
          <div id={"lossBillPhotoPreview"} className={"small"}></div>
          <div className={"field"}>
            <label>{"વેપારીનું વિઝિટિંગ કાર્ડ"}</label>
            <input
              id={"lossSupplierCard"}
              type={"file"}
              accept={"image/*"}
              onChange={(event) => {
                handlers.attachPurchasePhoto(
                  "supplierCardPhoto",
                  event.currentTarget,
                );
              }}
            />
          </div>
          <div id={"lossSupplierCardPreview"} className={"small"}></div>
        </div>
        <div id={"lossPreview"} className={"notice"}>
          {"ઓછો જથ્થો: 0 · અંદાજિત ખોટ: ₹0"}
        </div>
        <div className={"actions"}>
          <button
            type={"button"}
            className={"secondary"}
            data-action={"addPurchaseBillItem()"}
            onClick={() => {
              handlers.addPurchaseBillItem();
            }}
          >
            {"આ બિલમાં વસ્તુ ઉમેરો"}
          </button>
          <button
            type={"button"}
            data-action={"savePurchaseLoss()"}
            onClick={() => {
              handlers.savePurchaseLoss();
            }}
          >
            {"આખું ખરીદી બિલ સેવ કરો"}
          </button>
        </div>
        <div id={"pendingPurchaseItems"} className={"record-card"}>
          <span className={"small"}>{"હજુ આ બિલમાં કોઈ વસ્તુ ઉમેરેલી નથી."}</span>
        </div>
      </div>
      <div className={"panel"}>
        <h3>{"ખરીદીમાં થયેલી ખોટનો હિસાબ"}</h3>
        <div id={"purchaseLossSummary"} className={"notice"}></div>
        <div id={"purchaseLossList"}></div>
      </div>
    </section>
  );
}
