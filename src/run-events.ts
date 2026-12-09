import type { Evidence, RunStatus } from "./contracts.js";
import type { Diagnosis } from "./diagnosis.js";

export type FinalResult =
  | { status: "completed"; diagnosis: Diagnosis; evidence: Evidence[] }
  | { status: Exclude<RunStatus, "completed">; message: string };

export type RunUpdate =
  | { type: "run_started" }
  | { type: "tool_requested"; callId: string; toolName: string }
  | { type: "tool_started"; callId: string }
  | { type: "tool_succeeded"; callId: string }
  | { type: "tool_failed"; callId: string; code: string }
  | { type: "diagnosis_started" }
  | { type: "run_finished"; result: FinalResult };

export type RunEvent = RunUpdate & {
  runId: string;
  seq: number;
};
