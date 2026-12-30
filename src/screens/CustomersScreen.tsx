import { handlers } from "../workflows";
export function CustomersScreen() {
  return (
    <section id={"customers"} className={"tab hidden"}>
      <div className={"panel"}>
        <div className={"row"} style={{ alignItems: "center" }}>
          <h3 style={{ margin: "0", flex: "1" }}>
            {"ગ્રાહક પ્રોફાઇલ અને બાકી રકમ"}
          </h3>
          <button
            data-action={"openCustomerProfileForm()"}
            onClick={() => {
              handlers.openCustomerProfileForm();
            }}
            style={{ padding: "9px 11px" }}
          >
            {"＋ નવો ગ્રાહક"}
          </button>
        </div>
        <div className={"field"}>
          <label>{"ગ્રાહક શોધો"}</label>
          <input
            id={"customerFilter"}
            placeholder={"નામ અથવા મોબાઇલ"}
            onInput={() => {
              handlers.renderCustomers();
            }}
          />
        </div>
        <div id={"customerProfilePanel"}></div>
        <div id={"customerList"}></div>
      </div>
    </section>
  );
}
