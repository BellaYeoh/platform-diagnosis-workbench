import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import type { RunEvent, RunUpdate } from "./run-events.js";

const Input = z.object({
  question: z.string().trim().min(1).max(2_000),
});

createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/api/diagnosis") {
    res.writeHead(404).end();
    return;
  }

  let question: string;
  try {
    const chunks: Buffer[] = [];
    let bytes = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      bytes += buf.length;
      if (bytes > 16_384) { 
        // 超过 16KB 就返回 413（内容太大）并断开
        res.writeHead(413).end();
        return;
      }
      chunks.push(buf);
    }

    question = Input.parse(
      JSON.parse(Buffer.concat(chunks).toString("utf-8")),
    ).question;
  } catch {
    res.writeHead(400).end("Invalid question");
    return;
  }

  res.writeHead(200, {
    "Content-Type": "application/x-ndjson;charset=utf-8",
    "Cache-Control": "no-store",
  });

  const runId = randomUUID();
  let seq = 0;

  const emit = (update: RunUpdate) => {
    if (res.destroyed || res.writableEnded) return;
    const event: RunEvent = { ...update, runId, seq: ++seq };
    res.write(JSON.stringify(event) + "\n");
  };

  emit({ type: "run_started" });
  try {
    // 模拟模式：只用于观察传输，不代表真实查询。
    await sleep(500);
    emit({
      type: "tool_requested",
      callId: "mock-1",
      toolName: "get_page_config",
    });
    emit({ type: "tool_started", callId: "mock-1" });

    await sleep(500);
    if (question.includes("permission-management")) {
      emit({
        type: "tool_failed",
        callId: "mock-1",
        code: "",
      });
      emit({
        type: "run_finished",
        result: {
          status: "denied",
          message: "当前练习不允许查询该页面",
        },
      });
    } else {
      emit({
        type: "tool_succeeded",
        callId: "mock-1",
      });
      emit({
        type: "diagnosis_started",
      });
      await sleep(300);
      emit({
        type: "run_finished",
        result: {
          status: "completed",
          diagnosis: {
            summary: "模拟结果：字段配置为不可见",
            findings: [
              {
                statement: "nestedAddress.visible 为 false",
                evidenceIds: ["ev-1"],
              },
            ],
          },
          evidence: [
            {
              id: "ev-1",
              toolName: "get_page_config",
              toolCallId: "mock-1",
              data: {
                field: "nestedAddress",
                visible: false,
              },
            },
          ],
        },
      });
    }
  } catch {
    emit({
      type: "run_finished",
      result: {
        status: "failed",
        message: "本次未完成诊断",
      },
    });
  } finally {
    if (!res.destroyed) res.end();
  }
}).listen(3001, "127.0.0.1");
