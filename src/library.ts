import { readData, signal, writeData } from "ziran";
import * as files from "ziran/files/text";
import * as http from "ziran/http/text";
import { owner, accountKey, word } from "./session";
import { catalog, catalogUrl } from "./catalog";
import { classics, recognize, type Book } from "./paperclip";
import { cancelEpub, epubFrame } from "./epub-import";
import { closeGallery, galleryFrame } from "./gallery";
import { readVolume } from "./reader/reader";

const first = { id: "tao", title: "Tao Te Ching", author: "Lao Tzu" };
export const books = signal<Book[]>([first]);
export const status = signal("");
export const matches = signal<Book[]>(classics);
export const query = signal("");
export const more = signal(false);
let pendingQuery = "";
let page = 0;
let task = 0;
let online: Book | undefined;
const limit = 1024 * 1024;

function key(id: string) {
  return owner.value + "-" + id;
}
export function loadShelf() {
  cancelEpub();
  closeGallery();
  if (task) {
    if (online || pendingQuery) http.cancel(task);
    else files.cancel(task);
  }
  task = 0;
  online = undefined;
  query.value = "";
  pendingQuery = "";
  matches.value = classics;
  more.value = false;
  status.value = "";
  books.value = [first, ...JSON.parse(readData("inkfinity", key("shelf"), "[]"))];
}
export function open(book: Book) {
  const body = readData("inkfinity", key(book.id), "");
  if (book.id !== "tao" && !body) {
    status.value = "error";
    return;
  }
  readVolume(book.id, book.title, body);
}
export function search(extend = false) {
  if (task || !owner.value || accountKey() !== owner.value) return;
  const term = query.value.trim();
  if (!extend) {
    page = 0;
    matches.value = term ? [] : classics;
    more.value = false;
  }
  status.value = "";
  if (!term) return;
  const result = http.start({
    url: catalogUrl(term, page),
    method: "GET",
    body: "",
    headers: [],
    timeout: 30000,
    maxBytes: limit
  });
  if (result.state !== "started") {
    status.value = "search_error";
    return;
  }
  pendingQuery = term;
  online = undefined;
  task = result.id;
  status.value = "loading";
}
export function acquire(locale: number, book?: Book) {
  if (task || !owner.value || accountKey() !== owner.value) return;
  const result = book
    ? http.start({
        url:
          "https://www.gutenberg.org/cache/epub/" + book.id + "/pg" + book.id + ".txt",
        method: "GET",
        body: "",
        headers: [],
        timeout: 30000,
        maxBytes: limit
      })
    : files.openText(
        {
          title: word(locale, "import"),
          confirm: word(locale, "open"),
          cancel: word(locale, "cancel"),
          types: ["text/plain", "text/markdown"]
        },
        limit
      );
  if (result.state === "started") {
    task = result.id;
    online = book;
    status.value = "loading";
  } else status.value = result.state === "cancelled" ? "" : "error";
}
export function transferFrame(): boolean {
  if (epubFrame(saveBook)) return true;
  if (galleryFrame(saveBook)) return true;
  if (!task || accountKey() !== owner.value) return false;
  const result = online || pendingQuery ? http.poll(task) : files.poll(task);
  if (result.state === "pending") return false;
  task = 0;
  if (pendingQuery) {
    const term = pendingQuery;
    pendingQuery = "";
    status.value = "";
    if (term !== query.value.trim()) return true;
    const found =
      result.state === "done" && "body" in result && result.status === 200
        ? catalog(result.body)
        : undefined;
    if (!found) status.value = "search_error";
    else {
      matches.value = [...matches.value, ...found.items];
      more.value = found.next;
      page++;
      if (!matches.value.length) status.value = "empty";
    }
    return true;
  }
  status.value = result.state === "cancelled" ? "" : "error";
  if (result.state !== "done") return true;
  const raw = "text" in result ? result.text : result.status === 200 ? result.body : "";
  if (saveBook("name" in result ? result.name : "", raw, online)) status.value = "";
  return true;
}
export function saveBook(name: string, raw: string, source?: Book) {
  if (
    !owner.value ||
    owner.value !== accountKey() ||
    !raw.trim() ||
    raw.includes("\u0000")
  )
    return false;
  const body = raw.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const book = source ?? recognize(name, body, [...books.value, ...matches.value]);
  if (!source || source.id.startsWith("epub-")) {
    const base = book.id;
    let suffix = 1;
    while (books.value.some((item) => item.id === book.id))
      book.id = base + "-" + suffix++;
  }
  const items = [...books.value.slice(1), book];
  writeData("inkfinity", key(book.id), body);
  if (readData("inkfinity", key(book.id), "") !== body) return false;
  writeData("inkfinity", key("shelf"), JSON.stringify(items));
  if (readData("inkfinity", key("shelf"), "") !== JSON.stringify(items)) return false;
  books.value = [first, ...items];
  return true;
}
