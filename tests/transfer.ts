// Run in a disposable user data directory. This starts a real HTTP transfer.
import { print, readData } from "ziran";
import { accountOwner, accountStatus } from "waozi/entity/profile";
import { accountKey, owner } from "../src/session";
import {
  acquire,
  books,
  loadShelf,
  query,
  status,
  transferFrame
} from "../src/library";

export function main() {
  accountStatus.value = "ok";
  accountOwner.value = "";
  owner.value = accountKey();
  loadShelf();
  query.value = "Kafka";
  acquire(0, { id: "5200", title: "Metamorphosis", author: "Franz Kafka" });
  if (status.value !== "loading") throw new Error("transfer did not start");
  accountOwner.value = "second";
  if (transferFrame()) throw new Error("accepted stale result");
  owner.value = accountKey();
  loadShelf();
  if (query.value || status.value || transferFrame() || books.value.length !== 1)
    throw new Error("transfer survived switch");
  for (const key of ["local-guest", "owner-second"]) {
    if (
      readData("inkfinity", key + "-5200", "") ||
      readData("inkfinity", key + "-shelf", "")
    )
      throw new Error("wrote book during switch");
  }
  print("Cancelled pending transfer on account switch");
}
