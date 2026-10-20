import { useState } from "react";
import { applyCalm, currentCalm } from "../lib/themes";
import { CalmContext } from "./calm";

export default function CalmProvider({ children }) {
  const [calm, setCalm] = useState(currentCalm);

  const update = (next) => {
    setCalm(next);
    applyCalm(next);
  };

  // toggling calm on/off keeps saved option preferences
  const setOn = (on) => update({ ...calm, on });

  const setOption = (id, value) =>
    update({ ...calm, options: { ...calm.options, [id]: value } });

  return (
    <CalmContext.Provider value={{ ...calm, setOn, setOption }}>
      {children}
    </CalmContext.Provider>
  );
}
