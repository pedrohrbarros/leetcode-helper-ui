export type ColumnWidth = "--sidebar-width" | "--question-width";

const column_widths: ColumnWidth[] = ["--sidebar-width", "--question-width"];

// Runs before the page is drawn, so the columns don't jump from their default width to the saved one.
export const restore_widths_script = `try {
  for (const name of ${JSON.stringify(column_widths)}) {
    const width = localStorage.getItem(name);
    if (width) document.documentElement.style.setProperty(name, width);
  }
} catch {}`;

export function setColumnWidth(name: ColumnWidth, width: number) {
  document.documentElement.style.setProperty(name, `${Math.round(width)}px`);
}

export function saveColumnWidth(name: ColumnWidth, width: number) {
  setColumnWidth(name, width);
  try {
    localStorage.setItem(name, `${Math.round(width)}px`);
  } catch {
    // The browser may block storage. The width then lasts until the page is reloaded.
  }
}

export function resetColumnWidth(name: ColumnWidth) {
  document.documentElement.style.removeProperty(name);
  try {
    localStorage.removeItem(name);
  } catch {
    // Nothing was saved.
  }
}
