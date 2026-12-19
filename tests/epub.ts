// Run with a private display and disposable XDG_DATA_HOME.
import { print, readData } from "ziran";
import { accountOwner, accountStatus } from "waozi/entity/profile";
import { accountKey, owner } from "../src/session";
import { chooseEpub, importing, rejected } from "../src/epub-import";
import { appendChapter, type Publication } from "../src/epub";
import { books, loadShelf, saveBook, transferFrame } from "../src/library";
import { chapters, selectVolume } from "../src/reader/book";

export function main() {
  const book: Publication = {
    title: "Title",
    author: "Author",
    paths: [],
    sections: [],
    size: 0
  };
  appendChapter(
    book,
    "<html><body><h2>One<br/>Opening</h2><p>A &amp; <em>B</em></p><script>hidden</script></body></html>"
  );
  appendChapter(book, '<html><body><img src="cover.png"/></body></html>');
  appendChapter(
    book,
    "<html><head><title>Two</title></head><body><p>End</p></body></html>"
  );
  if (book.sections.join("|") !== "One Opening\nA & B|Two\nEnd")
    throw new Error("chapter text");
  let malformed = false;
  try {
    appendChapter(book, "<html/>");
  } catch {
    malformed = true;
  }
  if (!malformed) throw new Error("missing body");
  accountStatus.value = "ok";
  accountOwner.value = "";
  owner.value = accountKey();
  loadShelf();
  chooseEpub(0);
  if (!importing.value) throw new Error("picker");
  accountOwner.value = "second";
  transferFrame();
  const source = { id: "epub-check", title: book.title, author: book.author };
  const data = JSON.stringify(book.sections);
  if (importing.value || rejected.value || saveBook("book.epub", data, source))
    throw new Error("stale import");
  owner.value = accountKey();
  loadShelf();
  if (!saveBook("book.epub", data, source)) throw new Error("save");
  loadShelf();
  const item = books.value[1];
  selectVolume(
    item.id,
    item.title,
    readData<string>("inkfinity", owner.value + "-" + item.id, "")
  );
  if (
    chapters.length !== 2 ||
    chapters[0].title !== "One Opening" ||
    chapters[1].lines[0] !== "End"
  )
    throw new Error("reload");
  accountOwner.value = "";
  owner.value = accountKey();
  loadShelf();
  if (books.value.length !== 1) throw new Error("account isolation");
  print("EPUB text, cancelled picker, account isolation and saved chapters passed");
}
