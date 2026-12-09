"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import styles from "@/features/home/rider-home.module.css";

type AssemblyState = { phase: "ready" | "resetting" | "fitting" | "ignition" | "complete"; fitted: number };

const partInterval = 360;
const settleTime = 530;
const rideTime = 3400;

export function AssemblyGame({ children, parts }: { children: ReactNode; parts: readonly string[] }) {
  const statusId = useId();
  const [state, setState] = useState<AssemblyState>({ phase: "ready", fitted: 0 });
  const { fitted, phase } = state;
  const busy = phase === "resetting" || phase === "fitting" || phase === "ignition";
  const progress = { "--parts-fitted": fitted, "--ride-duration": `${rideTime}ms` } as CSSProperties;

  useEffect(() => {
    if (!busy) return;
    const lastPart = fitted === parts.length;
    const delay = phase === "ignition" ? rideTime : phase === "resetting" || lastPart ? settleTime : partInterval;
    const timer = window.setTimeout(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || phase === "ignition") {
        setState({ phase: "complete", fitted: parts.length });
      } else if (lastPart) {
        setState({ phase: "ignition", fitted });
      } else {
        setState({ phase: "fitting", fitted: fitted + 1 });
      }
    }, delay);
    return () => window.clearTimeout(timer);
  }, [busy, fitted, parts.length, phase]);

  function start() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setState((current) => {
      if (current.phase !== "ready" && current.phase !== "complete") return current;
      if (reduced) return { phase: "complete", fitted: parts.length };
      return current.phase === "complete" ? { phase: "resetting", fitted: 0 } : { phase: "fitting", fitted: 1 };
    });
  }

  const action = phase === "complete" ? "Build again" : phase === "ignition" ? "Test ride…" : busy ? "Assembling…" : "Assemble bike";
  const status = phase === "complete" ? "Bike assembled" : phase === "ignition" ? "Starting the engine and taking a lap"
    : phase === "fitting" ? `Fitting ${parts[fitted - 1]} · ${fitted} of ${parts.length}`
      : `${fitted} of ${parts.length} parts fitted`;

  return (
    <div className={styles.assembly}>
      <button
        type="button"
        className={styles.bikeFrame}
        aria-describedby={statusId}
        aria-disabled={busy || undefined}
        data-assembly-phase={phase}
        style={progress}
        onClick={start}
      >
        {children}
        <span className="btn btn-secondary btn-sm">{action}</span>
      </button>
      <p id={statusId} role="status" className={styles.assemblyStatus}>{status}</p>
    </div>
  );
}
