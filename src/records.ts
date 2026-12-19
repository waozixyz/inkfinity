import { validDate } from "./dates";
import { readData, signal, writeData } from "ziran";
import { dateText, today } from "ziran/time/time";
import { owner, accountKey } from "./session";
import type { Book } from "./paperclip";

export interface Entry {
  title: string;
  author: string;
  start: string;
  end: string;
  rating: string;
}
export const records = signal<Entry[]>([]);
export const draft = signal<Entry | undefined>(undefined);
export const cards = signal(false);
export const invalid = signal(false);
let index = -1;
function key() {
  return owner.value + "-records";
}
export function loadRecords() {
  draft.value = undefined;
  records.value = JSON.parse(readData("inkfinity", key(), "[]"));
}
export function edit(book?: Book, at = -1) {
  index = at;
  invalid.value = false;
  draft.value =
    at >= 0
      ? { ...records.value[at] }
      : {
          title: book?.title ?? "",
          author: book?.author ?? "",
          start: dateText(today()),
          end: "",
          rating: ""
        };
}
export function save() {
  const value = draft.value;
  if (!value || !owner.value || owner.value !== accountKey()) return;
  if (
    !value.title.trim() ||
    !validDate(value.start) ||
    (value.end && (!validDate(value.end) || value.end < value.start)) ||
    (value.rating && !/^(10|[1-9])$/.test(value.rating))
  ) {
    invalid.value = true;
    return;
  }
  const next = records.value.slice();
  if (index < 0) next.unshift(value);
  else next[index] = value;
  writeData("inkfinity", key(), JSON.stringify(next));
  records.value = next;
  draft.value = undefined;
}
