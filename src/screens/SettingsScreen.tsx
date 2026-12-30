import { handlers } from "../workflows";
export function SettingsScreen() {
  return (
    <section id={"settings"} className={"tab hidden"}>
      <div className={"panel"}>
        <h3>{"દુકાનની વિગતો"}</h3>
        <div className={"field"}>
          <label>{"દુકાનનું નામ"}</label>
          <input id={"shopName"} placeholder={"DM PACKAGING"} />
        </div>
        <div className={"field"}>
          <label>{"સરનામું"}</label>
          <input id={"shopAddress"} placeholder={"દુકાનનું સરનામું"} />
        </div>
        <div className={"row"}>
          <div className={"field"}>
            <label>{"મોબાઇલ નંબર"}</label>
            <input
              id={"shopPhone"}
              inputMode={"tel"}
              placeholder={"મોબાઇલ નંબર"}
            />
          </div>
          <div className={"field"}>
            <label>{"શહેર / વિસ્તાર"}</label>
            <input id={"shopCity"} placeholder={"ભાવનગર"} />
          </div>
        </div>
        <div className={"field"}>
          <label>{"વધારાની વિગતો"}</label>
          <input id={"shopExtra"} placeholder={"સમય, ઇમેઇલ વગેરે"} />
        </div>
        <button
          data-action={"saveShopDetails()"}
          onClick={() => {
            handlers.saveShopDetails();
          }}
        >
          {"દુકાનની વિગતો સેવ કરો"}
        </button>
      </div>
      <div className={"panel"}>
        <h3>{"મારો પાસવર્ડ બદલો"}</h3>
        <div className={"field"}>
          <label>{"હાલનો પાસવર્ડ"}</label>
          <div className={"password-eye-wrap"}>
            <input id={"oldPassword"} type={"password"} />
            <button
              type={"button"}
              className={"password-eye-btn"}
              aria-label={"પાસવર્ડ બતાવો"}
              data-action={"togglePasswordVisibility('oldPassword',this)"}
              onClick={(event) => {
                handlers.togglePasswordVisibility(
                  "oldPassword",
                  event.currentTarget,
                );
              }}
            >
              {"👁"}
            </button>
          </div>
        </div>
        <div className={"field"}>
          <label>{"નવો પાસવર્ડ"}</label>
          <div className={"password-eye-wrap"}>
            <input id={"newPassword"} type={"password"} />
            <button
              type={"button"}
              className={"password-eye-btn"}
              aria-label={"પાસવર્ડ બતાવો"}
              data-action={"togglePasswordVisibility('newPassword',this)"}
              onClick={(event) => {
                handlers.togglePasswordVisibility(
                  "newPassword",
                  event.currentTarget,
                );
              }}
            >
              {"👁"}
            </button>
          </div>
        </div>
        <div className={"field"}>
          <label>{"નવો પાસવર્ડ ફરી લખો"}</label>
          <div className={"password-eye-wrap"}>
            <input id={"confirmPassword"} type={"password"} />
            <button
              type={"button"}
              className={"password-eye-btn"}
              aria-label={"પાસવર્ડ બતાવો"}
              data-action={"togglePasswordVisibility('confirmPassword',this)"}
              onClick={(event) => {
                handlers.togglePasswordVisibility(
                  "confirmPassword",
                  event.currentTarget,
                );
              }}
            >
              {"👁"}
            </button>
          </div>
        </div>
        <button
          data-action={"changeMyPassword()"}
          onClick={() => {
            handlers.changeMyPassword();
          }}
        >
          {"પાસવર્ડ બદલો"}
        </button>
      </div>
      <div className={"panel"}>
        <h3>{"પાસવર્ડ રિકવરી PIN"}</h3>
        <div className={"small"} style={{ marginBottom: "10px" }}>
          {
            "પાસવર્ડ ભૂલી જાઓ ત્યારે આ 6 આંકડાના PIN થી નવો પાસવર્ડ બનાવી શકશો. PIN યાદ રાખો અને કોઈને આપશો નહીં."
          }
        </div>
        <div className={"field"}>
          <label>{"નવો / બદલવાનો Recovery PIN (6 આંકડા)"}</label>
          <input
            id={"ownerRecoveryPin"}
            type={"password"}
            inputMode={"numeric"}
            maxLength={6}
            placeholder={"6 આંકડાનો PIN"}
          />
        </div>
        <div className={"field"}>
          <label>{"Recovery PIN ફરી લખો"}</label>
          <input
            id={"ownerRecoveryPinConfirm"}
            type={"password"}
            inputMode={"numeric"}
            maxLength={6}
            placeholder={"PIN ફરી લખો"}
          />
        </div>
        <button
          type={"button"}
          data-action={"saveOwnerRecoveryPin()"}
          onClick={() => {
            handlers.saveOwnerRecoveryPin();
          }}
        >
          {"Recovery PIN સેવ કરો"}
        </button>
        <div className={"small"} style={{ marginTop: "8px" }}>
          {"PIN બદલવા માટે એપમાં Owner તરીકે Login હોવું જરૂરી છે."}
        </div>
      </div>
    </section>
  );
}
