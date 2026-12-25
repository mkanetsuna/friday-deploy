import * as monaco from "monaco-editor/esm/vs/editor/editor.api.js";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker.js?worker";
import { useEffect, useRef, useState } from "react";
import { patch, useOffice } from "./company";
import { control } from "./cluster";
import { launch } from "./windows";
Object.assign(self, {
  MonacoEnvironment: { getWorker: () => new EditorWorker() },
});
export default function Editor() {
  const host = useRef<HTMLDivElement>(null),
    [result, set] = useState("");
  useEffect(() => {
    const e = monaco.editor.create(host.current!, {
      automaticLayout: true,
      theme: "vs-dark",
      value: useOffice.getState().draft,
      minimap: { enabled: false },
      fontSize: 16,
    });
    e.onDidChangeModelContent(() => patch({ draft: e.getValue() }));
    return () => e.dispose();
  }, []);
  return (
    <div className="tool">
      <h3>production.json　／　Monaco</h3>
      <p>
        replicas は 0（自動）〜16、canary は
        0〜100%。仮想クラスタのみ変更できます。
      </p>
      <div ref={host} style={{ height: 245 }} />
      <button
        onClick={() => {
          try {
            const { replicas, canary } = JSON.parse(useOffice.getState().draft);
            if (
              !Number.isInteger(replicas) ||
              replicas < 0 ||
              replicas > 16 ||
              !Number.isInteger(canary) ||
              canary < 0 ||
              canary > 100
            )
              throw Error();
            control("manual", replicas);
            control("canary", canary);
            set("適用しました");
          } catch {
            set("JSON の形式と数値の範囲を確認してください");
          }
        }}
      >
        適用
      </button>
      <button onClick={() => launch(9)}>Cluster ↗</button>
      {result}
    </div>
  );
}
