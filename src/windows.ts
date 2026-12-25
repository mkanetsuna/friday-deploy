import { create } from "zustand";
export const names = [
  "Deploy",
  "CatDog",
  "CatSlack",
  "Career",
  "CatTerminal",
  "GitCat",
  "MeowJira",
  "CatCalendar",
  "CatExpense",
  "Cluster",
  "Data Center",
  "CatSQL",
  "Code",
  "CatAI",
  "Link",
  "Browser",
];
export const labels = [
  "タイピング",
  "監視",
  "社内チャット",
  "キャリア",
  "コマンド",
  "レビュー",
  "チケット",
  "予定",
  "損失額",
  "仮想 K8s",
  "データセンター",
  "打鍵分析",
  "構成エディタ",
  "ローカルAI",
  "対戦・協力",
  "初代ゲーム",
];
const defaults = [1, 2, 3, 0];
export const useDesk = create(() => ({
  order: defaults,
  open: defaults,
  menu: false,
  version: 0,
}));
export function launch(i: number) {
  const { order, open } = useDesk.getState();
  useDesk.setState({
    order: [...order.filter((j) => j !== i), i],
    open: open.includes(i) ? open : [...open, i],
    menu: false,
  });
}
export function hide(i: number, close = false) {
  const { order, open } = useDesk.getState();
  useDesk.setState({
    order: order.filter((j) => j !== i),
    open: close ? open.filter((j) => j !== i) : open,
  });
}
export function reset() {
  useDesk.setState((s) => ({
    order: defaults,
    open: defaults,
    menu: false,
    version: s.version + 1,
  }));
}
