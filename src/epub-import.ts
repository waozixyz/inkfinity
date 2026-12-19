import { signal } from "ziran";
import * as files from "ziran/files/transfer";
import { workspace, type Workspace } from "ziran/files/workspace";
import { open, type Archive } from "ziran/zip/zip";
import { publication, readSection, type Publication } from "./epub";
import { owner, accountKey, word } from "./session";
import type { Book } from "./paperclip";

export const importing = signal(false);
export const rejected = signal(false);
let session = "";
let ticket = 0;
let temp: Workspace | undefined;
let archive: Archive | undefined;
let book: Publication | undefined;
let index = 0;
const filename = "source.epub";

export function cancelEpub() {
  if (ticket) files.cancel(ticket);
  ticket = 0;
  if (archive) archive.close();
  archive = undefined;
  if (temp) temp.close();
  temp = undefined;
  book = undefined;
  session = "";
  index = 0;
  importing.value = false;
  rejected.value = false;
}
function fail() {
  cancelEpub();
  rejected.value = true;
}
export function chooseEpub(locale: number) {
  if (importing.value || !owner.value || owner.value !== accountKey()) return;
  rejected.value = false;
  session = owner.value;
  try {
    temp = workspace("inkfinity-epub");
    const result = files.importFile(
      {
        title: word(locale, "epub"),
        confirm: word(locale, "open"),
        cancel: word(locale, "cancel"),
        types: ["application/epub+zip"]
      },
      temp.root(),
      filename,
      16 * 1024 * 1024
    );
    if (result.state === "started") {
      ticket = result.id;
      importing.value = true;
    } else if (result.state === "cancelled") cancelEpub();
    else fail();
  } catch {
    fail();
  }
}

// Resolve one spine document per frame. No shelf state is published until
// every linear entry has decoded and the initiating account is still active.
export function epubFrame(save: (name: string, body: string, source: Book) => boolean) {
  if (!importing.value) return false;
  if (session !== owner.value || session !== accountKey()) {
    cancelEpub();
    return true;
  }
  try {
    if (ticket && temp) {
      const result = files.poll(ticket);
      if (result.state === "pending") return false;
      ticket = 0;
      if (result.state === "cancelled") cancelEpub();
      else if (result.state !== "done") fail();
      else {
        archive = open(temp.root(), filename);
        temp.close();
        temp = undefined;
        book = publication(archive);
      }
    } else if (book && archive) {
      readSection(archive, book, index++);
      if (index === book.paths.length) {
        const item = {
          id: "epub-" + Date.now(),
          title: book.title,
          author: book.author
        };
        if (
          book.sections.length &&
          session === owner.value &&
          session === accountKey() &&
          save(filename, JSON.stringify(book.sections), item)
        )
          cancelEpub();
        else fail();
      }
    } else fail();
  } catch {
    fail();
  }
  return true;
}
