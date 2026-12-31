import { createContext, type ReactNode, useContext } from "react";

/**
 * D506: what covers the conversation while Chat's first screen is open, or null. The conversation draws
 * it over its transcript and under its composer, which stays the real one, and makes the transcript
 * inert, so nothing under the cover can be reached by a key or a screen reader.
 */
const CoverContext = createContext<ReactNode>(null);
export const OpeningCoverProvider = CoverContext.Provider;
export const useOpeningCover = (): ReactNode => useContext(CoverContext);
