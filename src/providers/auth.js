import { createContext, useContext } from "react";

export const AuthContext = createContext({
  user: null,
  ready: false,
});

export function useAuth() {
  return useContext(AuthContext);
}
