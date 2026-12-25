import { create } from "zustand";
import { createActor, createMachine } from "xstate";
import { Subject } from "rxjs";
import {
  BasicTracerProvider,
  SimpleSpanProcessor,
  InMemorySpanExporter,
} from "@opentelemetry/sdk-trace-base";
import code from "./pod.wasm?url&inline";
import type { Metric } from "./game";
const engine = new WebAssembly.Instance(
  new WebAssembly.Module(
    Uint8Array.from(atob(code.split(",")[1]), (c) => c.charCodeAt(0)),
  ),
);
const pod = engine.exports.pod as (
  i: number,
  load: number,
  n: number,
  canary: number,
  retry: number,
) => number;
const breaker = createActor(
  createMachine({
    initial: "closed",
    states: {
      closed: { on: { fail: "open" } },
      open: { on: { probe: "halfOpen" } },
      halfOpen: { on: { fail: "open", ok: "closed" } },
    },
  }),
).start();
export const telemetry = new Subject<Metric>();
const exporter = new InMemorySpanExporter();
const provider = new BasicTracerProvider({
  spanProcessors: [new SimpleSpanProcessor(exporter)],
});
const tracer = provider.getTracer("friday-os");
export const traces = () => exporter.getFinishedSpans().slice(-12).reverse();
const base = { cpu: 35, latency: 102, error: 0, down: 0, pods: 4, event: "" };
export const useCluster = create(() => ({
  replicas: 4,
  manual: 0,
  canary: 0,
  chaos: 0,
  loss: 0,
  retries: 0,
  breaker: "closed",
  m: base,
  rows: [] as { cpu: number; mem: number; status: string; v: number }[],
  ticks: 0,
}));
export function evolve(m: Metric, charge = true) {
  const s = useCluster.getState(),
    fault = s.chaos > 0;
  breaker.send({
    type: m.down >= 3 || fault ? "fail" : s.breaker === "open" ? "probe" : "ok",
  });
  const state = String(breaker.getSnapshot().value);
  const retries =
    state === "open" ? 0 : Math.min(32, m.down * 5 + (m.down ? s.retries : 0));
  const load = Math.min(100, m.cpu + (fault ? 65 : 0));
  const replicas =
    s.manual ||
    Math.min(16, Math.max(m.pods, Math.ceil((load * 4) / 65), fault ? 8 : 0));
  const rows = Array.from({ length: replicas }, (_, i) => {
    const v = Number(i < Math.ceil((replicas * s.canary) / 100));
    const packed = pod(
        i,
        load,
        replicas,
        v,
        retries + (fault && i < 2 ? 100 : 0),
      ),
      cpu = Math.floor(packed / 10000),
      mem = packed % 10000;
    return {
      cpu,
      mem,
      v,
      status:
        mem > 512
          ? s.rows[i]?.status && s.rows[i].status !== "Running"
            ? "CrashLoopBackOff"
            : "OOMKilled"
          : "Running",
    };
  });
  const failed = rows.filter((p) => p.status !== "Running").length;
  useCluster.setState({
    rows,
    replicas,
    retries,
    breaker: state,
    m,
    ticks: s.ticks + 1,
    chaos: Math.max(0, s.chaos - Number(charge)),
    loss:
      s.loss +
      (charge ? Math.round(m.error * 17 + failed * 300 + retries * 15) : 0),
  });
}
export function control(action: "manual" | "canary" | "chaos", value: number) {
  useCluster.setState({ [action]: value });
  evolve(useCluster.getState().m, false);
}
export function resetCluster(keepFault = false) {
  useCluster.setState({
    loss: 0,
    retries: 0,
    chaos: keepFault ? useCluster.getState().chaos : 0,
  });
  evolve(base, false);
  evolve(base, false);
}
telemetry.subscribe((m) => {
  if (exporter.getFinishedSpans().length >= 256) exporter.reset();
  const span = tracer.startSpan("input.simulate", {
    attributes: { "service.down": m.down, cpu: m.cpu, "latency.ms": m.latency },
  });
  evolve(m);
  span.end();
});
evolve(base, false);
