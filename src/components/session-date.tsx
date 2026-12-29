"use client";

import { useLocalDate } from "@/use-local-date";

type SessionDateProps = {
  date: string;
  className?: string;
};

export function SessionDate({ date, className }: SessionDateProps) {
  return (
    <time className={className} dateTime={date}>
      {useLocalDate(date)}
    </time>
  );
}
