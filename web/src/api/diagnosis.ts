import type { RunEvent } from "../../../src/run-events";

export async function readDiagnosis(
  question: string,
  onEvent: (event: RunEvent) => void,
) {
  const res = await fetch("/api/diagnosis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });

  if (!res.ok || !res.body) {
    throw new Error("无法开始诊断，请检查输入或服务连接");
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) throw new Error("连接已结束，未收到最终结果");

      pending += value;
      let newline = pending.indexOf("\n");
      while (newline >= 0) {
        const line = pending.slice(0, newline).trim();
        pending = pending.slice(newline + 1);

        if (line) {
          // 本地练习：前后端共享类型，暂不做运行时协议校验。
          const event = JSON.parse(line) as RunEvent;
          onEvent(event);
          if (event.type === "run_finished") return event.result;
        }

        newline = pending.indexOf("\n");
      }
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
