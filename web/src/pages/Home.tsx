import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { MousePointer2, Smartphone } from "lucide-react";
import { EventFeed } from "@/components/EventFeed";
import { KeyboardGrid } from "@/components/KeyboardGrid";
import { MouseOrb } from "@/components/MouseOrb";
import { PairPanel } from "@/components/PairPanel";
import { StatusSummary } from "@/components/StatusSummary";
import type { KeyboardLayoutMode } from "@/data/keyboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { supportedKeyCount, useKeyboardStore, type ModifierMode } from "@/store/useKeyboardStore";
import type { MouseEventPayload } from "@/types/protocol";

const mouseSensitivityLevels = [
  { label: "1", multiplier: 0.45 },
  { label: "2", multiplier: 0.6 },
  { label: "3", multiplier: 0.75 },
  { label: "4", multiplier: 0.9 },
  { label: "5", multiplier: 1 },
  { label: "6", multiplier: 1.15 },
  { label: "7", multiplier: 1.3 },
  { label: "8", multiplier: 1.5 },
  { label: "9", multiplier: 1.75 },
  { label: "10", multiplier: 2.05 },
] as const;

function HoldMouseButtonControl({
  label,
  button,
  enabled,
  onMouseEvent,
}: {
  label: string;
  button: "left" | "right";
  enabled: boolean;
  onMouseEvent: (payload: MouseEventPayload, description?: string) => void;
}) {
  const pointerIdRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    return () => {
      if (pressed) {
        onMouseEvent(
          {
            event_type: "button_up",
            button,
          },
          `鼠标${label}释放`,
        );
      }
    };
  }, [button, label, onMouseEvent, pressed]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!enabled || pointerIdRef.current !== null) {
      return;
    }
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    setPressed(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    onMouseEvent(
      {
        event_type: "button_down",
        button,
      },
      `鼠标${label}按下`,
    );
  };

  const releaseMouseButton = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (pointerIdRef.current !== event.pointerId) {
      return;
    }
    event.preventDefault();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerIdRef.current = null;
    setPressed(false);
    onMouseEvent(
      {
        event_type: "button_up",
        button,
      },
      `鼠标${label}释放`,
    );
  };

  return (
    <Button
      variant="secondary"
      className={cn(
        "h-10 rounded-full px-4 text-xs",
        pressed && "border-cyan-300/60 bg-cyan-300/18 text-cyan-50",
      )}
      disabled={!enabled}
      onPointerDown={handlePointerDown}
      onPointerUp={releaseMouseButton}
      onPointerCancel={releaseMouseButton}
      onContextMenu={(event) => event.preventDefault()}
    >
      鼠标{label}
    </Button>
  );
}

function MouseControlBar({
  mouseEnabled,
  sensitivityIndex,
  onToggleMouse,
  onMouseEvent,
  onSensitivityChange,
}: {
  mouseEnabled: boolean;
  sensitivityIndex: number;
  onToggleMouse: () => void;
  onMouseEvent: (payload: MouseEventPayload, description?: string) => void;
  onSensitivityChange: (nextIndex: number) => void;
}) {
  const currentSensitivity = mouseSensitivityLevels[sensitivityIndex];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="secondary" className="h-10 rounded-full px-4 text-xs" onClick={onToggleMouse}>
        <MousePointer2 className="mr-2 h-4 w-4" />
        {mouseEnabled ? "关闭鼠标" : "开启鼠标"}
      </Button>
      <HoldMouseButtonControl label="左键" button="left" enabled={mouseEnabled} onMouseEvent={onMouseEvent} />
      <HoldMouseButtonControl label="右键" button="right" enabled={mouseEnabled} onMouseEvent={onMouseEvent} />
      <div className="inline-flex h-10 items-center rounded-full border border-white/10 bg-white/5 px-3 text-xs font-medium text-slate-200">
        灵敏度 {currentSensitivity.label}
      </div>
      <Button
        variant="secondary"
        className="h-10 min-w-10 rounded-full px-0 text-base"
        disabled={sensitivityIndex <= 0}
        onClick={() => onSensitivityChange(Math.max(0, sensitivityIndex - 1))}
      >
        -
      </Button>
      <Button
        variant="secondary"
        className="h-10 min-w-10 rounded-full px-0 text-base"
        disabled={sensitivityIndex >= mouseSensitivityLevels.length - 1}
        onClick={() => onSensitivityChange(Math.min(mouseSensitivityLevels.length - 1, sensitivityIndex + 1))}
      >
        +
      </Button>
    </div>
  );
}

export default function Home() {
  const [isFullscreenMode, setIsFullscreenMode] = useState(false);
  const [layoutMode, setLayoutMode] = useState<KeyboardLayoutMode>("compact75");
  const [mouseEnabled, setMouseEnabled] = useState(true);
  const [mouseSensitivityIndex, setMouseSensitivityIndex] = useState(4);
  const {
    deviceId,
    serverUrl,
    connectionStatus,
    targetName,
    lastResult,
    activeModifiers,
    modifierMode,
    feed,
    sessionId,
    onlinePcClients,
    activeSessions,
    devices,
    statusLoaded,
    connect,
    pair,
    pairByCode,
    sendKeyTap,
    sendKeyDown,
    sendKeyUp,
    sendMouseEvent,
    setModifierMode,
    setServerUrl,
    clearModifiers,
    refreshStatus,
  } = useKeyboardStore();

  useEffect(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreenMode(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const fullscreenHint = useMemo(
    () =>
      isFullscreenMode
        ? "已进入全屏键盘，可直接切换 75% / 87 键布局并保持鼠标控制。"
        : "支持键盘全屏模式，手机横屏后会自动缩放整套 75% 或 87 键布局。",
    [isFullscreenMode],
  );
  const mouseSensitivity = mouseSensitivityLevels[mouseSensitivityIndex].multiplier;

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }

      await document.documentElement.requestFullscreen();
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (orientation: "landscape" | "portrait" | "natural" | "any") => Promise<void>;
      };
      if (orientation.lock) {
        await orientation.lock("landscape").catch(() => undefined);
      }
    } catch {
      // Ignore browsers that do not support fullscreen or orientation lock.
    }
  };

  if (isFullscreenMode) {
    return (
      <main className="fixed inset-0 z-50 h-screen overflow-hidden bg-slate-950">
        <section className="flex h-full min-h-0 flex-col">
          <div className="shrink-0 px-3 pt-3">
            <div className="pointer-events-auto">
              <MouseControlBar
                mouseEnabled={mouseEnabled}
                sensitivityIndex={mouseSensitivityIndex}
                onToggleMouse={() => setMouseEnabled((value) => !value)}
                onMouseEvent={sendMouseEvent}
                onSensitivityChange={setMouseSensitivityIndex}
              />
            </div>
          </div>
          <div className="min-h-0 flex-1">
            <KeyboardGrid
              immersive
              chromeHidden
              layoutMode={layoutMode}
              modifierMode={modifierMode}
              activeModifiers={activeModifiers}
              onKeyPress={sendKeyTap}
              onKeyDown={sendKeyDown}
              onKeyUp={sendKeyUp}
            />
          </div>
          {mouseEnabled ? <MouseOrb immersive onMouseEvent={sendMouseEvent} sensitivity={mouseSensitivity} /> : null}
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1480px] flex-col gap-5 px-4 py-5 md:px-6 md:py-6">
      <section className="rounded-[32px] border border-white/10 bg-slate-950/70 p-6 shadow-[0_28px_90px_rgba(0,0,0,0.45)] backdrop-blur-xl">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="mb-2 text-xs tracking-[0.28em] text-cyan-300">WEB CONTROL CONSOLE</p>
            <h1 className="text-4xl font-semibold tracking-tight text-white md:text-5xl">Cloud Keyboard</h1>
            <p className="mt-3 text-sm leading-6 text-slate-300 md:text-base">
              服务端提供网页键盘，浏览器直接控制已注册的 Windows PC。当前界面采用 React
              组件化结构，并支持 87 键全屏模式，便于后续在手机横屏场景下直接操作。
            </p>
            <p className="mt-2 text-xs text-slate-400">{fullscreenHint}</p>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <Badge variant="slate">React + TypeScript + Tailwind</Badge>
            <MouseControlBar
              mouseEnabled={mouseEnabled}
              sensitivityIndex={mouseSensitivityIndex}
              onToggleMouse={() => setMouseEnabled((value) => !value)}
              onMouseEvent={sendMouseEvent}
              onSensitivityChange={setMouseSensitivityIndex}
            />
            <Button variant="secondary" onClick={toggleFullscreen}>
              <Smartphone className="mr-2 h-4 w-4" />
              键盘全屏
            </Button>
          </div>
        </div>

        <StatusSummary
          connectionStatus={connectionStatus}
          targetName={targetName}
          lastResult={lastResult}
          keyCount={supportedKeyCount}
          modifierMode={modifierMode}
        />
      </section>

      <section className="grid gap-5 xl:grid-cols-[380px_minmax(0,1fr)]">
        <PairPanel
          serverUrl={serverUrl}
          deviceId={deviceId}
          activeModifiers={activeModifiers}
          sessionId={sessionId}
          onlinePcClients={onlinePcClients}
          activeSessions={activeSessions}
          statusLoaded={statusLoaded}
          devices={devices}
          onServerUrlChange={setServerUrl}
          onConnect={connect}
          onPair={pair}
          onPairByCode={pairByCode}
          onClearModifiers={clearModifiers}
          onRefreshStatus={() => {
            void refreshStatus();
          }}
        />
        <EventFeed items={feed} />
      </section>

      <KeyboardGrid
        layoutMode={layoutMode}
        onLayoutModeChange={setLayoutMode}
        modifierMode={modifierMode}
        onModifierModeChange={setModifierMode}
        activeModifiers={activeModifiers}
        onKeyPress={sendKeyTap}
        onKeyDown={sendKeyDown}
        onKeyUp={sendKeyUp}
        onToggleFullscreen={toggleFullscreen}
      />
      {mouseEnabled ? <MouseOrb onMouseEvent={sendMouseEvent} sensitivity={mouseSensitivity} /> : null}
    </main>
  );
}
