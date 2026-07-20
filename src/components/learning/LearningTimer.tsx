import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/Button";

export function LearningTimer({ courseId }: { courseId: string }) {
  const [isActive, setIsActive] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    let interval: any = null;
    if (isActive) {
      interval = setInterval(() => {
        setSeconds((s) => s + 1);
      }, 1000);
    } else if (!isActive && seconds !== 0) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isActive, seconds]);

  const toggleTimer = () => {
    if (!isActive) {
      startTimeRef.current = Date.now();
    }
    setIsActive(!isActive);
  };

  const endSession = async () => {
    if (seconds < 5) {
      setIsActive(false);
      setSeconds(0);
      startTimeRef.current = null;
      return;
    }

    try {
      const res = await fetch("/api/learning/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course_id: courseId,
          duration_seconds: seconds,
          start_time: startTimeRef.current ? new Date(startTimeRef.current).toISOString() : undefined
        })
      });
      if (res.ok) {

      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsActive(false);
      setSeconds(0);
      startTimeRef.current = null;
    }
  };

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? hrs + ":" : ""}${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="flex items-center justify-between p-3 bg-brand/5 border border-brand/20 rounded-lg" aria-live="polite">
      <div>
        <h4 className="text-sm font-bold text-ink">Learning Session Timer</h4>
        <p className="text-xs text-ink-muted">Track your study time automatically.</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-xl font-mono font-bold text-brand w-20 text-center">
          {formatTime(seconds)}
        </div>
        {!isActive && seconds === 0 ? (
          <Button size="sm" variant="primary" onClick={toggleTimer} aria-label="Start Learning">Start</Button>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" variant={isActive ? "outline" : "primary"} onClick={toggleTimer} aria-label={isActive ? "Pause" : "Resume"}>
              {isActive ? "Pause" : "Resume"}
            </Button>
            <Button size="sm" variant="danger" onClick={endSession} aria-label="Stop and Save Session">Stop</Button>
          </div>
        )}
      </div>
    </div>
  );
}
