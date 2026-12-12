import { createContext, useContext } from "react";
import type { User } from "./types";

export const SessionContext = createContext<User | null>(null);

export function useSession(): User {
  const user = useContext(SessionContext);
  if (!user) throw new Error("SessionContext is not ready");
  return user;
}
