import { readData, signal, writeData } from "ziran";
import * as files from "ziran/files/text";
import * as http from "ziran/http/text";
import { owner, accountKey, word } from "./session";
import { recognize, type Book } from "./paperclip";
import { readVolume } from "./reader/reader";

const first = { id: "tao", title: "Tao Te Ching", author: "Lao Tzu" };
export const books = signal<Book[]>([first]);
export const status = signal("");
let task = 0;
let online: Book | undefined;
const limit = 1024 * 1024;

function key(id: string) {
  return owner.value + "-" + id;
}
export function loadShelf() {
  if (task) {
    if (online) http.cancel(task);
    else files.cancel(task);
  }
  task = 0;
  online = undefined;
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
  if (!task || accountKey() !== owner.value) return false;
  const result = online ? http.poll(task) : files.poll(task);
  if (result.state === "pending") return false;
  task = 0;
  status.value = result.state === "cancelled" ? "" : "error";
  if (result.state !== "done") return true;
  const raw = "text" in result ? result.text : result.status === 200 ? result.body : "";
  if (!raw.trim() || raw.includes("\u0000")) return true;
  const body = raw.replace(/\r\n?/g, "\n");
  const book =
    online ?? recognize("name" in result ? result.name : "", body, books.value);
  const items = [...books.value.slice(1), book];
  writeData("inkfinity", key(book.id), body);
  if (readData("inkfinity", key(book.id), "") !== body) return true;
  writeData("inkfinity", key("shelf"), JSON.stringify(items));
  books.value = [first, ...items];
  status.value = "";
  return true;
}
