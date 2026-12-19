import { signal } from "ziran";
import { accountOwner, accountStatus, profile } from "waozi/entity/profile";
import { t } from "./i18n/locale";

export const owner = signal("");
export function accountKey() {
  if (accountStatus.value !== "ok") return "";
  return accountOwner.value ? "owner-" + accountOwner.value : "local-guest";
}
export function diaryScope() {
  if (!accountKey()) return undefined;
  if (!accountOwner.value) return { owner: "", node: "", localUser: "breeze.guest" };
  const info = profile.value;
  const node = info.nodes[info.preferred];
  if (!node || info.owner_id !== accountOwner.value) return undefined;
  return { owner: accountOwner.value, node };
}
export function word(locale: number, id: string) {
  return t(locale, "apps_" + id);
}
