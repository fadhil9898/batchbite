import { createContext, useContext } from "react";

// { user, isAdmin, notify, signIn, logout, loginNotice }
export const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);

export const FormErrorsContext = createContext({});
