import { Icon } from "./Desktop";
import { names } from "./windows";
import { Apps } from "./Apps";
import "./style.css";
export default { title: "CatOS/Desktop" };
export const Dock = () => (
  <div className="dock">
    {names.map((n, id) => (
      <Icon key={n} id={id} />
    ))}
  </div>
);
export const Windows = () => (
  <div style={{ display: "flex", gap: 20 }}>
    {[1, 2, 3].map((id) => (
      <div
        key={id}
        style={{ width: 285, background: id === 1 ? "#191a31" : "#fff9eb" }}
      >
        <Apps id={id} />
      </div>
    ))}
  </div>
);
