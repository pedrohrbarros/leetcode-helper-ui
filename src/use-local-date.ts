import { useSyncExternalStore } from "react";

const date_format = { dateStyle: "medium", timeStyle: "short" } as const;

const subscribe = () => () => {}; // The date never changes.

// Formats a date in the user's time zone, such as "28 Dec 2026, 15:42". Only the browser knows the time
// zone, so this is empty until the page has loaded there.
export function useLocalDate(date: string) {
  return useSyncExternalStore(
    subscribe,
    () => new Date(date).toLocaleString("en-GB", date_format),
    () => "",
  );
}
