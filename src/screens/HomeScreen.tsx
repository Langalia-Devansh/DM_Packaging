import {SalesAnalysis} from "../SalesAnalysis";
import { handlers } from "../workflows";
import { useDashboard } from "../dashboard";
export function HomeScreen() {
  const metrics = useDashboard();
  const money = (value: number) => "₹" + value.toLocaleString("en-IN");
  return (
    <section id={"home"} className={"tab hidden"}>
      <div className="dashboard-heading"><h2>ડેશબોર્ડ</h2><p>તમારા વ્યવસાયનો સારાંશ</p></div>
      <div className="dashboard-metrics">
        <details className="card daily-sales">
          <summary><span className="k">આજનું વેચાણ</span><strong className="v">{money(metrics.todayBills.reduce((sum, bill) => sum + bill.total, 0))}</strong>
            <span className="small"><span>આજનાં બિલ</span> ({metrics.todayBills.length})</span></summary>
          {metrics.todayBills.length ? <ul>{metrics.todayBills.map((bill, i) => <li key={i}>#{bill.number} · {money(bill.total)}</li>)}</ul> : <p>આજે કોઈ બિલ નથી.</p>}
        </details>
        {[
          ["કુલ વેચાણ", money(metrics.sales)], ["વેચાણ બિલ", metrics.bills],
          ["સ્ટોક વસ્તુઓ", metrics.items], ["ઉધાર બાકી", money(metrics.due)],
        ].map(([label, value]) => <div className="card" key={label}>
          <div className="k">{label}</div><div className="v">{value}</div>
        </div>)}
      </div>
      <SalesAnalysis />
      <div className={"panel"}>
        <h3>{"ઝડપી કામ"}</h3>
        <div className={"actions"}>
          <button
            data-action={"showTab('sale')"}
            onClick={() => {
              handlers.showTab("sale");
            }}
          >
            {"＋ નવું વેચાણ"}
          </button>
          <button
            className={"secondary"}
            data-action={"showTab('stock')"}
            onClick={() => {
              handlers.showTab("stock");
            }}
          >
            {"સ્ટોક જુઓ"}
          </button>
          <button
            className={"secondary"}
            data-action={
              "showTab('sale');document.getElementById('salesHistoryPanel')?.scrollIntoView({behavior:'smooth'})"
            }
            onClick={() => handlers.showTab("history")}
          >
            {"જૂના બિલ ફરી પ્રિન્ટ કરો"}
          </button>
        </div>
      </div>
    </section>
  );
}
