import { ref } from "vue";
import { readDiagnosis } from "../api/diagnosis";
import type { FinalResult, RunEvent } from "../../../src/run-events";

/**
 * 
 * @returns 
 * running          是否正在调查
 * events.          事件数组 -> 时间线
 * result           最终结果
 * connectionError  连接错误信息
 * submit           提交函数
 */
export function useDiagnosisRun() {
  const running = ref(false);
  const events = ref<RunEvent[]>([]);
  const result = ref<FinalResult | null>(null);
  const connectionError = ref("");

  async function submit(question: string) {
    const input = question.trim();
    if (running.value || !input) return;

    events.value = [];
    result.value = null;
    connectionError.value = "";
    running.value = true;

    try {
      result.value = await readDiagnosis(input, (event) => {
        events.value.push(event);
      });
    } catch (error) {
      connectionError.value =
        error instanceof Error ? error.message : "诊断连接异常";
    } finally {
      running.value = false;
    }
  }

  return { running, events, result, connectionError, submit };
}
