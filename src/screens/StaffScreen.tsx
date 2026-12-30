import { handlers } from "../workflows";
export function StaffScreen() {
  return (
    <section id={"staff"} className={"tab hidden"}>
      <div className={"panel"}>
        <h3>{"કર્મચારી એકાઉન્ટ (મહત્તમ 3)"}</h3>
        <div className={"field"}>
          <label>{"કર્મચારીનું નામ"}</label>
          <input id={"empName"} placeholder={"નામ"} />
        </div>
        <div className={"field"}>
          <label>{"Username"}</label>
          <input id={"empUser"} placeholder={"ઉદાહરણ: staff1"} />
        </div>
        <div className={"field"}>
          <label>{"Password"}</label>
          <input
            id={"empPass"}
            type={"password"}
            placeholder={"કર્મચારીનો પાસવર્ડ"}
          />
        </div>
        <div className={"field"}>
          <label>{"પરવાનગી"}</label>
          <select id={"empRole"}>
            <option value={"sales"}>{"વેચાણ અને બિલિંગ"}</option>
            <option value={"stock"}>{"સ્ટોક મેનેજમેન્ટ"}</option>
            <option value={"both"}>{"વેચાણ અને સ્ટોક"}</option>
          </select>
        </div>
        <button
          data-action={"addEmployee()"}
          onClick={() => {
            handlers.addEmployee();
          }}
        >
          {"કર્મચારી ઉમેરો"}
        </button>
        <div id={"staffList"} style={{ marginTop: "14px" }}></div>
      </div>
    </section>
  );
}
