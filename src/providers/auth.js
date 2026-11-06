import { createContext, useContext } from "react";

export const AuthContext = createContext({
  user: null,
  ready: false,
  recovery: false,
  clearRecovery: () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}
