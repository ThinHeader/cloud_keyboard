import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { MousePointer2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { MouseEventPayload } from "@/types/protocol";

interface MouseOrbProps {
  onMouseEvent: (payload: MouseEventPayload, description?: string) => void;
  immersive?: boolean;
  sensitivity?: number;
}

const ORB_SIZE = 104;
const IMMERSIVE_ORB_SIZE = 82;
const INNER_DOT_LIMIT = 18;
const IMMERSIVE_INNER_DOT_LIMIT = 14;
const TAP_MOVE_THRESHOLD = 10;
const MOVE_TICK_MS = 16;
const DIRECTION_DEAD_ZONE = 0.22;
const BASE_MOVE_SPEED = 9;
const IMMERSIVE_MOVE_SPEED = 8;

export function MouseOrb({ onMouseEvent, immersive = false, sensitivity = 1 }: MouseOrbProps) {
  const pointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const moveTimerRef = useRef<number | null>(null);
  const directionRef = useRef({ x: 0, y: 0, active: false });
  const movedDistanceRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [visualOffset, setVisualOffset] = useState({ x: 0, y: 0 });
  const orbSize = immersive ? IMMERSIVE_ORB_SIZE : ORB_SIZE;
  const knobLimit = immersive ? IMMERSIVE_INNER_DOT_LIMIT : INNER_DOT_LIMIT;
  const knobSize = immersive ? 36 : 48;

  useEffect(() => {
    const moveSpeed = (immersive ? IMMERSIVE_MOVE_SPEED : BASE_MOVE_SPEED) * sensitivity;
    moveTimerRef.current = window.setInterval(() => {
      const direction = directionRef.current;
      if (!direction.active) {
        return;
      }

      const dx = Math.round(direction.x * moveSpeed);
      const dy = Math.round(direction.y * moveSpeed);
      if (dx === 0 && dy === 0) {
        return;
      }

      onMouseEvent(
        {
          event_type: "move",
          dx,
          dy,
        },
        `鼠标移动 ${dx}, ${dy}`,
      );
    }, MOVE_TICK_MS);

    return () => {
      if (moveTimerRef.current !== null) {
        window.clearInterval(moveTimerRef.current);
      }
    };
  }, [immersive, onMouseEvent, sensitivity]);

  const orbStyle = useMemo(
    () => ({
      width: `${orbSize}px`,
      height: `${orbSize}px`,
    }),
    [orbSize],
  );

  const resetInteraction = () => {
    pointerIdRef.current = null;
    originRef.current = null;
    movedDistanceRef.current = 0;
    directionRef.current = { x: 0, y: 0, active: false };
    setIsDragging(false);
    setVisualOffset({ x: 0, y: 0 });
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    originRef.current = { x: event.clientX, y: event.clientY };
    movedDistanceRef.current = 0;
    directionRef.current = { x: 0, y: 0, active: false };
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId || !originRef.current) {
      return;
    }
    event.preventDefault();
    const totalX = event.clientX - originRef.current.x;
    const totalY = event.clientY - originRef.current.y;
    const distance = Math.hypot(totalX, totalY);
    movedDistanceRef.current = Math.max(movedDistanceRef.current, distance);

    if (distance <= 0.001) {
      directionRef.current = { x: 0, y: 0, active: false };
      setVisualOffset({ x: 0, y: 0 });
      return;
    }

    const angle = Math.atan2(totalY, totalX);
    const radius = Math.min(knobLimit, distance);
    const normalizedX = totalX / distance;
    const normalizedY = totalY / distance;
    directionRef.current = {
      x: normalizedX,
      y: normalizedY,
      active: radius / knobLimit >= DIRECTION_DEAD_ZONE,
    };
    setVisualOffset({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
    });
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== event.pointerId) {
      return;
    }
    event.preventDefault();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (movedDistanceRef.current <= TAP_MOVE_THRESHOLD) {
      onMouseEvent(
        {
          event_type: "click",
          button: "left",
        },
        "鼠标左键",
      );
    }
    resetInteraction();
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current === event.pointerId && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    resetInteraction();
  };

  return (
    <div
      className={cn(
        "pointer-events-none fixed bottom-5 right-5 z-[70] flex items-end justify-end",
        immersive ? "top-3 right-3 bottom-auto items-start" : "bottom-5 right-5",
      )}
    >
      <div className="pointer-events-auto flex flex-col items-center gap-2">
        {!immersive ? (
          <div className="rounded-full border border-cyan-300/20 bg-slate-900/85 px-3 py-1 text-[11px] text-cyan-100 shadow-lg backdrop-blur">
            轻点左键，拖动移动
          </div>
        ) : null}
        <div
          style={orbStyle}
          className={cn(
            "relative flex items-center justify-center rounded-full border border-cyan-300/25 bg-[radial-gradient(circle_at_30%_30%,rgba(56,189,248,0.24),rgba(15,23,42,0.92))] shadow-[0_14px_42px_rgba(8,47,73,0.36)] backdrop-blur-xl select-none touch-none",
            immersive && "border-cyan-300/18 bg-[radial-gradient(circle_at_35%_35%,rgba(56,189,248,0.18),rgba(15,23,42,0.82))] shadow-[0_10px_30px_rgba(8,47,73,0.28)]",
            isDragging && "border-cyan-200/60 shadow-[0_18px_54px_rgba(34,211,238,0.24)]",
          )}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <div className={cn("absolute rounded-full border border-white/10", immersive ? "inset-2.5" : "inset-3")} />
          <div className={cn("absolute rounded-full border border-cyan-200/10", immersive ? "inset-[1.15rem]" : "inset-5")} />
          <div
            className="flex items-center justify-center rounded-full border border-cyan-200/35 bg-cyan-300/12 text-cyan-50 shadow-[inset_0_1px_8px_rgba(255,255,255,0.12)] transition-transform"
            style={{
              width: `${knobSize}px`,
              height: `${knobSize}px`,
              transform: `translate(${visualOffset.x}px, ${visualOffset.y}px)`,
            }}
          >
            <MousePointer2 className={cn(immersive ? "h-4.5 w-4.5" : "h-5 w-5")} />
          </div>
        </div>
      </div>
    </div>
  );
}
