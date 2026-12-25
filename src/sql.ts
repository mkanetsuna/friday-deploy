import * as duck from "@duckdb/duckdb-wasm";
import wasm from "@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url";
import worker from "@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url";
export async function runSQL(rows: object[], sql: string) {
  if (!/^\s*select\s/i.test(sql) || sql.trim().replace(/;$/, "").includes(";"))
    throw Error("SELECT 文を1つ入力してください");
  const w = new Worker(worker),
    db = new duck.AsyncDuckDB(new duck.VoidLogger(), w);
  const timer = setTimeout(() => {
    void db.terminate();
  }, 60000);
  try {
    await db.instantiate(wasm);
    await db.open({ maximumThreads: 1, query: { castBigIntToDouble: true } });
    const conn = await db.connect();
    await conn.query(
      "CREATE TABLE typing_history(word VARCHAR,accuracy INTEGER,duration_ms INTEGER, day VARCHAR)",
    );
    if (rows.length) {
      await db.registerFileText("rounds.json", JSON.stringify(rows));
      await conn.query(
        "INSERT INTO typing_history SELECT word,accuracy,duration_ms,day FROM read_json_auto('rounds.json')",
      );
    }
    await conn.query("SET enable_external_access=false");
    const result = await conn.query(
      "SELECT * FROM (" +
        sql.trim().replace(/;$/, "") +
        ") AS summary LIMIT 100",
    );
    return [
      result.schema.fields.map((f) => f.name).join(" | "),
      ...result.toArray().map((r) => Object.values(r.toJSON()).join(" | ")),
    ].join("\n");
  } finally {
    clearTimeout(timer);
    await db.terminate();
  }
}
