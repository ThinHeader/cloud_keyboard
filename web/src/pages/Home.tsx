import { useEffect, useMemo, useState } from "react";
import { Smartphone } from "lucide-react";
import { EventFeed } from "@/components/EventFeed";
import { KeyboardGrid } from "@/components/KeyboardGrid";
import { PairPanel } from "@/components/PairPanel";
import { StatusSummary } from "@/components/StatusSummary";
import type { KeyboardLayoutMode } from "@/data/keyboardLayout";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { supportedKeyCount, useKeyboardStore } from "@/store/useKeyboardStore";

export default function Home() {
  const [isFullscreenMode, setIsFullscreenMode] = useState(false);
  const [layoutMode, setLayoutMode] = useState<KeyboardLayoutMode>("compact75");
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
        ? "已进入全屏键盘，适合手机横屏直接操作。"
        : "支持键盘全屏模式，手机横屏后会自动缩放整套 87 键。",
    [isFullscreenMode],
  );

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
        <section className="h-full">
          <KeyboardGrid
            immersive
            chromeHidden
            layoutMode={layoutMode}
            modifierMode={modifierMode}
            activeModifiers={activeModifiers}
            onKeyPress={sendKeyTap}
            onToggleFullscreen={toggleFullscreen}
          />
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
        onToggleFullscreen={toggleFullscreen}
      />
    </main>
  );
}
