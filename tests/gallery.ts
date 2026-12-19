// Run with a private display and disposable XDG_DATA_HOME.
import { print, readData } from "ziran";
import { accountOwner, accountStatus } from "waozi/entity/profile";
import { accountKey, owner } from "../src/session";
import { browse, busy, candidates, folder, gallery } from "../src/gallery";
import { books, loadShelf, saveBook, transferFrame } from "../src/library";

export function main() {
  const rows = candidates(["Same.txt", "skip.pdf", "Same.txt", "A.MD"]);
  if (
    rows.length !== 3 ||
    rows[0].index !== 3 ||
    rows[1].index !== 0 ||
    rows[2].index !== 2
  )
    throw new Error("lost file identity");
  accountStatus.value = "ok";
  accountOwner.value = "";
  owner.value = accountKey();
  loadShelf();
  browse(0);
  if (!busy.value) throw new Error("picker did not start");
  accountOwner.value = "second";
  transferFrame();
  if (
    busy.value ||
    folder.value ||
    gallery.value.length ||
    saveBook("Same.txt", "stale")
  )
    throw new Error("folder survived switch");
  owner.value = accountKey();
  loadShelf();
  if (!saveBook("Same.txt", "one") || !saveBook("Same.txt", "two"))
    throw new Error("save");
  loadShelf();
  const a = books.value[1],
    b = books.value[2];
  if (
    a.id === b.id ||
    readData<string>("inkfinity", owner.value + "-" + a.id, "") !== "one" ||
    readData<string>("inkfinity", owner.value + "-" + b.id, "") !== "two"
  )
    throw new Error("same name collision");
  accountOwner.value = "";
  owner.value = accountKey();
  loadShelf();
  if (books.value.length !== 1) throw new Error("leaked books");
  print(
    "Folder cancellation, account isolation, duplicate names and durable copies passed"
  );
}
