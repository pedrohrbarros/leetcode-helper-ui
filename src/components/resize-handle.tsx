"use client";

import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";
import {
  type ColumnWidth,
  resetColumnWidth,
  saveColumnWidth,
  setColumnWidth,
} from "@/column-widths";
import styles from "./resize-handle.module.css";

const keyboard_step = 24;

type ResizeHandleProps = {
  name: ColumnWidth;
  label: string;
};

// Resizes the column right before it. The column's own CSS sets the smallest and largest width.
export function ResizeHandle({ name, label }: ResizeHandleProps) {
  const handle_ref = useRef<HTMLDivElement>(null);
  const [percentage, setPercentage] = useState(50);

  function getColumn() {
    return handle_ref.current!.previousElementSibling!.getBoundingClientRect();
  }

  function measure() {
    const { width } = handle_ref.current!.parentElement!.getBoundingClientRect();
    setPercentage(Math.round((getColumn().width / width) * 100));
  }

  // Saves the width that the column really has, which may differ from what was asked for.
  function save() {
    saveColumnWidth(name, getColumn().width);
    measure();
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    setColumnWidth(name, event.clientX - getColumn().left);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? keyboard_step : -keyboard_step;
    setColumnWidth(name, getColumn().width + step);
    save();
  }

  function handleDoubleClick() {
    resetColumnWidth(name);
    measure();
  }

  return (
    <div
      ref={handle_ref}
      className={styles.handle}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={percentage}
      title="Drag to resize, double-click to reset"
      tabIndex={0}
      onFocus={measure}
      onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={handlePointerMove}
      onLostPointerCapture={save}
      onKeyDown={handleKeyDown}
      onDoubleClick={handleDoubleClick}
    />
  );
}
