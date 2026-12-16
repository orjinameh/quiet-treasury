import { CheckCircle2, CircleDashed, Loader2, XCircle } from "lucide-react";
import type { CheckStatus } from "@/lib/types";

export function StatusPill({
  status,
  label,
}: {
  status: CheckStatus | "blocked" | "ready" | "confirmed" | "rehearsal";
  label?: string;
}) {
  const map: Record<string, { className: string; text: string; Icon: typeof CheckCircle2; spin?: boolean }> = {
    idle: { className: "pill-neutral", text: "Idle", Icon: CircleDashed },
    running: { className: "pill-info", text: "Running", Icon: Loader2, spin: true },
    pass: { className: "pill-success", text: "Pass", Icon: CheckCircle2 },
    ready: { className: "pill-success", text: "Ready", Icon: CheckCircle2 },
    fail: { className: "pill-danger", text: "Fail", Icon: XCircle },
    blocked: { className: "pill-danger", text: "Blocked", Icon: XCircle },
    confirmed: { className: "pill-success", text: "Confirmed", Icon: CheckCircle2 },
    rehearsal: { className: "pill-warn", text: "Rehearsal", Icon: CircleDashed },
  };
  const entry = map[status] ?? map.idle;
  const Icon = entry.Icon;
  return (
    <span className={`pill ${entry.className}`}>
      <Icon size={13} className={entry.spin ? "spin" : undefined} aria-hidden="true" />
      {label ?? entry.text}
    </span>
  );
}
