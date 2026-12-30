import { handlers } from "../workflows";
export function AccountsScreen() {
  return (
    <section id={"accounts"} className={"tab hidden"}>
      <div className={"panel"}>
        <h3>{"આવક–જાવક / ખર્ચ હિસાબ"}</h3>
        <div className={"notice"}>
          {
            "ચા-નાસ્તો, સ્ટેશનરી, લાઇટ બિલ, ભાડું અને અન્ય આવક-ખર્ચનો અલગ હિસાબ અહીં રાખો."
          }
        </div>
        <div className={"row"}>
          <div className={"field"}>
            <label>{"પ્રકાર"}</label>
            <select
              id={"accountType"}
              onChange={() => {
                handlers.refreshAccountHeads();
              }}
            >
              <option value={"expense"}>{"જાવક / ખર્ચ"}</option>
              <option value={"income"}>{"આવક / જમા"}</option>
            </select>
          </div>
          <div className={"field"}>
            <label>{"તારીખ"}</label>
            <input id={"accountDate"} type={"date"} />
          </div>
        </div>
        <div className={"field"}>
          <label>{"ખાતાનું નામ"}</label>
          <select id={"accountHead"}></select>
        </div>
        <div className={"field"}>
          <label>{"રકમ (₹)"}</label>
          <input
            id={"accountAmount"}
            type={"number"}
            min={"0.01"}
            step={"0.01"}
            placeholder={"રકમ લખો"}
          />
        </div>
        <div className={"field"}>
          <label>{"વિગત / નોંધ"}</label>
          <input
            id={"accountNote"}
            placeholder={"જેમ કે ડિસેમ્બર મહિનાનું લાઇટ બિલ"}
          />
        </div>
        <button
          data-action={"saveAccountEntry()"}
          onClick={() => {
            handlers.saveAccountEntry();
          }}
        >
          {"＋ હિસાબ સેવ કરો"}
        </button>
      </div>
      <div className={"panel"}>
        <h3>{"ખાતાનું નામ ઉમેરો"}</h3>
        <div className={"field"}>
          <label>{"નવું ખાતાનું નામ"}</label>
          <input id={"newAccountHead"} placeholder={"જેમ કે ટ્રાન્સપોર્ટ ખર્ચ"} />
        </div>
        <div className={"actions"}>
          <button
            className={"secondary"}
            data-action={"addAccountHead()"}
            onClick={() => {
              handlers.addAccountHead();
            }}
          >
            {"ખાતાનું નામ ઉમેરો"}
          </button>
        </div>
      </div>
      <div className={"panel"}>
        <h3>{"આવક–જાવકનો સારાંશ"}</h3>
        <div id={"accountSummary"}></div>
        <div className={"actions"}>
          <button
            className={"secondary"}
            data-action={"printAccountReport()"}
            onClick={() => {
              handlers.printAccountReport();
            }}
          >
            {"રિપોર્ટ પ્રિન્ટ / PDF"}
          </button>
        </div>
      </div>
      <div className={"panel"}>
        <h3>{"હિસાબની નોંધો"}</h3>
        <div className={"field"}>
          <label>{"મહિનો પસંદ કરો"}</label>
          <input
            id={"accountMonth"}
            type={"month"}
            onChange={() => {
              handlers.renderAccounts();
            }}
          />
        </div>
        <div id={"accountEntries"}></div>
      </div>
    </section>
  );
}
