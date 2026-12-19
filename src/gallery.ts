import { signal } from "ziran";
import * as files from "ziran/files/text";
import { accountKey, owner, word } from "./session";

export interface Candidate {
  index: number;
  name: string;
  selected: boolean;
}
export const gallery = signal<Candidate[]>([]);
export const folder = signal("");
export const busy = signal(false);
export const failed = signal(false);
let handle = 0;
let task = 0;
let queue: Candidate[] = [];
let session = "";

export function candidates(names: string[]) {
  const entries: Candidate[] = [];
  const supported = /\.(txt|text|md)$/i;
  for (let index = 0; index < names.length; index++) {
    if (supported.test(names[index]))
      entries.push({ index, name: names[index], selected: false });
  }
  return entries.sort((a, b) =>
    a.name < b.name ? -1 : a.name === b.name ? a.index - b.index : 1
  );
}
export function closeGallery() {
  if (task) files.cancel(task);
  if (handle) files.cancel(handle);
  handle = 0;
  task = 0;
  session = "";
  queue = [];
  gallery.value = [];
  folder.value = "";
  busy.value = false;
  failed.value = false;
}
export function browse(locale: number) {
  if (busy.value || !owner.value || accountKey() !== owner.value) return;
  closeGallery();
  session = owner.value;
  const result = files.openFolder({
    title: word(locale, "folder"),
    confirm: word(locale, "browse"),
    cancel: word(locale, "cancel"),
    types: ["text/plain", "text/markdown"]
  });
  if (result.state === "started") {
    task = result.id;
    busy.value = true;
  } else failed.value = result.state !== "cancelled";
}
function next() {
  while (queue.length) {
    const result = files.readFolderText(handle, queue[0].index, 1048576);
    if (result.state === "started") {
      task = result.id;
      busy.value = true;
      return;
    }
    failed.value = true;
    queue.shift();
  }
  busy.value = false;
  if (!failed.value) closeGallery();
}
export function importSelected() {
  if (busy.value || !handle || session !== accountKey() || session !== owner.value)
    return;
  queue = gallery.value.filter((entry) => entry.selected);
  failed.value = false;
  if (queue.length) next();
}
export function galleryFrame(save: (name: string, body: string) => boolean) {
  if (!session) return false;
  if (session !== accountKey() || session !== owner.value) {
    closeGallery();
    return true;
  }
  if (!task) return false;
  const result = files.poll(task);
  if (result.state === "pending") return false;
  const id = task;
  task = 0;
  if (!handle) {
    busy.value = false;
    if (result.state === "done" && result.names) {
      handle = id;
      folder.value = result.name;
      gallery.value = candidates(result.names);
    } else {
      files.cancel(id);
      failed.value = result.state !== "cancelled";
    }
  } else {
    const entry = queue[0];
    if (
      result.state === "done" &&
      result.name === entry.name &&
      save(entry.name, result.text)
    ) {
      gallery.value = gallery.value.filter((item) => item.index !== entry.index);
    } else failed.value = true;
    queue.shift();
    next();
  }
  return true;
}
