import { handlers } from "../workflows";
export function ArtisanScreen() {
  return (
    <section id={"artisan"} className={"tab hidden"}>
      <div className="panel">
        <h3>બંચમાંથી પેકેટ બનાવો</h3>
        <div className="mini-grid">
          <label className="field">કારીગરનું નામ<input id="packingName" /></label>
          <div className="field">
            <label htmlFor="packingStockSearch">બંચનો સ્ટોક શોધો</label>
            <input id="packingStockSearch" type="search" placeholder="વસ્તુ અથવા સાઇઝ શોધો" onInput={()=>handlers.refreshJobStockOptions()} />
            <select id="packingStock" aria-label="બંચનો સ્ટોક" />
          </div>
          <label className="field">આપેલા બંચ<input id="packingBunches" type="number" min="1" step="1" /></label>
          <label className="field">એક બંચમાં નંગ<input id="packingPieces" type="number" min="1" step="1" placeholder="1000" /></label>
          <label className="field">એક પેકેટમાં નંગ<input id="packingSize" type="number" min="1" step="1" placeholder="100" /></label>
          <label className="field">પેકેટ દીઠ મજૂરી<input id="packingRate" type="number" min="0" step="0.01" /></label>
        </div>
        <button onClick={()=>handlers.issuePacking()}>બંચ કારીગરને આપો</button>
      </div>
      <div className={"panel"}>
        <h3>{"કારીગર / બહાર કામ માટે માલ આપ્યો"}</h3>
        <div className={"notice"}>
          {
            "કારીગરને આપેલો માલ સ્ટોકમાંથી ઘટશે. પાછો આવેલો ન વપરાયેલો માલ સ્ટોકમાં ફરી ઉમેરાશે. મજૂરીનો હિસાબ અલગથી રહેશે."
          }
        </div>
        <div className={"field"}>
          <label>{"કારીગરનું નામ"}</label>
          <input id={"jobName"} placeholder={"કારીગરનું નામ"} />
        </div>
        <div className={"row"}>
          <div className={"field"}>
            <label>{"મોબાઇલ નંબર"}</label>
            <input id={"jobPhone"} inputMode={"tel"} placeholder={"મોબાઇલ"} />
          </div>
          <div className={"field"}>
            <label>{"સરનામું"}</label>
            <input id={"jobAddress"} placeholder={"સરનામું / વિસ્તાર"} />
          </div>
        </div>
        <div className={"field"}>
          <label>{"કામની વિગત"}</label>
          <input
            id={"jobWork"}
            placeholder={"ઉદાહરણ: પેકેટ બનાવવાનું / દુકાનનું કામ"}
          />
        </div>
        <div className={"field"}>
          <label>{"વસ્તુ / સાઇઝ (સ્ટોકમાંથી)"}</label>
          <input id="jobStockSearch" type="search" placeholder="વસ્તુ અથવા સાઇઝ શોધો" onInput={()=>handlers.refreshJobStockOptions()} />
          <select id={"jobStock"}></select>
        </div>
        <div className={"mini-grid"}>
          <div className={"field"}>
            <label>{"આપેલો જથ્થો"}</label>
            <input
              id={"jobIssued"}
              type={"number"}
              min={"0"}
              step={"0.01"}
              placeholder={"જથ્થો"}
            />
          </div>
          <div className={"field"}>
            <label>{"પરત આવેલો માલ"}</label>
            <input
              id={"jobReturned"}
              type={"number"}
              min={"0"}
              step={"0.01"}
            />
          </div>
        </div>
        <div className={"mini-grid"}>
          <div className={"field"}>
            <label>{"તૈયાર થયેલા પેકેટ / કામના નંગ"}</label>
            <input
              id={"jobOutput"}
              type={"number"}
              min={"0"}
              step={"0.01"}
            />
          </div>
          <div className={"field"}>
            <label>{"મજૂરી દર (₹ / નંગ)"}</label>
            <input
              id={"jobLaborRate"}
              type={"number"}
              min={"0"}
              step={"0.01"}
            />
          </div>
        </div>
        <div className={"field"}>
          <label>{"આપેલી મજૂરી / એડવાન્સ (₹)"}</label>
          <input
            id={"jobLaborPaid"}
            type={"number"}
            min={"0"}
            step={"0.01"}
          />
        </div>
        <div id={"jobPreview"} className={"notice"}>
          
        </div>
        <button
          data-action={"saveArtisanJob()"}
          onClick={() => {
            handlers.saveArtisanJob();
          }}
        >
          {"કામની વિગત સેવ કરો"}
        </button>
      </div>
      <div className={"panel"}>
        <h3>{"કારીગરોના કામનો ઇતિહાસ"}</h3>
        <div id={"artisanSummary"} className={"notice"}></div>
        <div id={"artisanList"}></div>
      </div>
    </section>
  );
}
