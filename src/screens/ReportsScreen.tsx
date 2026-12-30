import { handlers } from "../workflows";
export function ReportsScreen() {
  return (
    <section id={"reports"} className={"tab hidden"}>
      <div className={"panel"}>
        <h3>{"વેચાણ અને નફાનો રિપોર્ટ"}</h3>
        <div id={"reportSummary"}></div>
        <div className="report-actions">
          <button
            className={"secondary"}
            data-action={"printReportPDF('sales')"}
            onClick={() => {
              handlers.printReportPDF("sales");
            }}
          >
            {"વેચાણની વિગતો PDF / પ્રિન્ટ"}
          </button>
          <button
            className={"secondary"}
            data-action={"printReportPDF('stock')"}
            onClick={() => {
              handlers.printReportPDF("stock");
            }}
          >
            {"સ્ટોકની વિગતો PDF / પ્રિન્ટ"}
          </button>
          <button
            className={"secondary"}
            data-action={"exportData()"}
            onClick={() => {
              handlers.exportData();
            }}
          >
            {"ડેટા બેકઅપ (JSON) ડાઉનલોડ"}
          </button>
          <button
            className={"secondary"}
            type={"button"}
            data-action={"$('importBackupFile').click()"}
            onClick={() => {
              document.getElementById("importBackupFile")?.click();
            }}
          >
            {"JSON બેકઅપમાંથી ડેટા પાછો લાવો"}
          </button>
        </div>
        <input
          id={"importBackupFile"}
          type={"file"}
          accept={".json,application/json"}
          style={{ display: "none" }}
          onChange={(event) => {
            handlers.importData(event.currentTarget);
          }}
        />
        <div className={"small"}>
          {
            "જૂની JSON બેકઅપ ફાઇલ પસંદ કરીને સ્ટોક અને અન્ય સેવ કરેલી વિગતો પાછી લાવી શકો છો."
          }
        </div>
      </div>
    </section>
  );
}
