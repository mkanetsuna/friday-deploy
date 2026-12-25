import { simulation } from "./game";
let step = simulation(0);
self.onmessage = ({ data: d }) => {
  if (d.reset) step = simulation(d.item);
  else self.postMessage(step(d.time, d.ok, d.combo, d.streak, d.skill));
};
