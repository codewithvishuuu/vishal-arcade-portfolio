import { createContext, useContext } from "react";

const CommandContext = createContext(() => {});

export const CommandProvider = CommandContext.Provider;
export const useOpenCommand = () => useContext(CommandContext);
