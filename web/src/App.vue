<script setup lang="ts">
import { ref } from "vue";
import { useDiagnosisRun } from "./composables/useDiagnosisRun.ts";
import type { RunEvent } from "../../src/run-events.ts";

const question = ref("dynamic-form 的 nestedAddress 字段不显示，请检查");
const { running, events, result, connectionError, submit } = useDiagnosisRun();

function eventLabel(event: RunEvent): string {
  switch (event.type) {
    case "run_started":
      return "开始调查";
    case "tool_requested":
      return `模型请求工具：${event.toolName}（${event.callId}）`;
    case "tool_started":
      return `正在查询配置 （${event.callId}）`;
    case "tool_succeeded":
      return `配置查询成功（${event.callId}）`;
    case "tool_failed":
      return `配置查询失败：${event.code}（${event.callId}）`;
    case "diagnosis_started":
      return "正在整理诊断建议";
    case "run_finished":
      return event.result.status === "completed"
        ? "诊断建议已生成"
        : `调查结束，未生成诊断建议：${event.result.message}`;
  }
}

function evidenceText(id: string) {
  const current = result.value;
  if (!current || current.status !== "completed") return "";

  const item = current.evidence.find((item) => item.id === id);
  return item ? JSON.stringify(item.data, null, 2) : "证据不可用";
}
</script>

<template>
  <main>
    <h1>配置平台故障诊断工作台</h1>

    <form @submit.prevent="submit(question)">
      <label for="question">故障描述</label>
      <div>
        <textarea id="question" v-model="question" rows="3" />
      </div>
      <button :disabled="running || !question.trim()">
        {{ running ? "调查中" : "开始调查" }}
      </button>
    </form>

    <section v-if="events.length" aria-live="polite">
      <h2>执行时间线</h2>
      <ol>
        <li v-for="event in events" :key="`${event.runId}:${event.seq}`">
          {{ eventLabel(event) }}
        </li>
      </ol>
    </section>

    <p v-if="connectionError" role="alert">{{ connectionError }}</p>
    <section v-if="result?.status === 'completed'">
      <h2>诊断建议（引用已校验，结论待核对）</h2>
      <p>{{ result.diagnosis.summary }}</p>

      <article
        v-for="(finding, index) in result.diagnosis.findings"
        :key="index"
      >
        <p>{{ finding.statement }}</p>
        <details v-for="id in finding.evidenceIds" :key="id">
          <summary>查看证据 {{ id }}</summary>
          <pre>{{ evidenceText(id) }}</pre>
        </details>
      </article>
    </section>

    <section v-else-if="result">
      <h2>未生成诊断建议</h2>
      <p>{{ result.message }}</p>
    </section>
  </main>
</template>
