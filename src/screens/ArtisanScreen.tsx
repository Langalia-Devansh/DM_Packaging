import { handlers } from "../workflows";
export function ArtisanScreen() {
  return (
    <section id={"artisan"} className={"tab hidden"}>
      <div className="panel">
        <h3>કારીગરોના કામનો ઇતિહાસ</h3>
        <div className="actions">
          <input id="artisanFilter" type="search" placeholder="કારીગર અથવા વસ્તુ શોધો" onInput={()=>handlers.renderArtisanJobs()} />
          <button onClick={()=>handlers.artisanPdf()}>કામનો PDF</button>
        </div>
        <div id="artisanSummary" className="notice" />
        <div id="artisanList" />
      </div>
      <details className="panel">
        <summary>નવું પેકેટનું કામ</summary>
      <div className="panel">
        <h3>૧૦૦ નંગના પેકેટ બનાવો</h3>
        <div className="mini-grid">
          <label className="field">કારીગરનું નામ<input id="packingName" /></label>
          <div className="field">
            <label htmlFor="packingStockSearch">વસ્તુ / સાઇઝ (સ્ટોકમાંથી)</label>
            <input id="packingStockSearch" list="packingOptions" placeholder="વસ્તુ અથવા સાઇઝ શોધો" onChange={()=>handlers.chooseArtisanStock("packing")} />
            <datalist id="packingOptions" />
            <select id="packingStock" hidden aria-hidden="true" />
          </div>
          <label className="field">આપેલો જથ્થો (સ્ટોકના એકમમાં)<input id="packingBunches" type="number" min="1" step="1" /></label>
          <label className="field">સ્ટોકના એક એકમમાં નંગ<input id="packingPieces" type="number" min="1" step="1" /></label>
          <input id="packingSize" type="hidden" value="100" readOnly />
          <label className="field">પેકેટ દીઠ મજૂરી<input id="packingRate" type="number" min="0" step="0.01" /></label>
        </div>
        <button onClick={()=>handlers.issuePacking()}>માલ કારીગરને આપો</button>
      </div>
      </details>
      <details className="panel"><summary>અન્ય કામની નોંધ</summary>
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
          />
        </div>
        <div className={"field"}>
          <label>{"વસ્તુ / સાઇઝ (સ્ટોકમાંથી)"}</label>
          <input id="jobStockSearch" list="jobOptions" placeholder="વસ્તુ અથવા સાઇઝ શોધો" onChange={()=>handlers.chooseArtisanStock("job")} />
          <datalist id="jobOptions" />
          <select id="jobStock" hidden aria-hidden="true" />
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
      </details>
    </section>
  );
}
