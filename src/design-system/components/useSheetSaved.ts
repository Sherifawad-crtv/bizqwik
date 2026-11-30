import { createContext, useContext } from "react";

/** For a form that stays open after it saves and clears itself (guest invitation,
 * drop-in): call the returned function once the save went through, so closing the
 * sheet afterwards doesn't ask "Discard changes?" about what is already saved.
 * Sheet provides the real function; outside a sheet it does nothing. */
export const SheetSavedContext = createContext<() => void>(() => {});
export const useSheetSaved = () => useContext(SheetSavedContext);
