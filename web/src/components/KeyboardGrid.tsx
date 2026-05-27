import { useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Expand, Keyboard, Minimize } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  arrowCluster,
  compact75FunctionKeyGroups,
  compact75KeyboardRows,
  functionKeyGroups,
  keyboardLayoutOptions,
  type KeyboardLayoutMode,
  mainKeyboardRows,
  modifierKeyCodes,
  navigationRows,
  systemKeyGroup,
} from "@/data/keyboardLayout";
import { cn } from "@/lib/utils";
import type { KeyboardKey } from "@/types/keyboard";
import type { ModifierMode } from "@/store/useKeyboardStore";

interface KeyboardGridProps {
  activeModifiers: string[];
  onKeyPress: (keyCode: string) => void;
  onKeyDown?: (keyCode: string) => void;
  onKeyUp?: (keyCode: string) => void;
  immersive?: boolean;
  onToggleFullscreen?: () => void;
  chromeHidden?: boolean;
  layoutMode?: KeyboardLayoutMode;
  onLayoutModeChange?: (layoutMode: KeyboardLayoutMode) => void;
  modifierMode?: ModifierMode;
  onModifierModeChange?: (mode: ModifierMode) => void;
}

const TKL_KEYBOARD_WIDTH = 1260;
const TKL_KEYBOARD_HEIGHT = 454;
const TKL_KEYBOARD_HEIGHT_FULLSCREEN = 536;
const COMPACT_75_WIDTH = 1234;
const COMPACT_75_HEIGHT = 440;
const COMPACT_75_HEIGHT_FULLSCREEN = 522;

function KeyButton({
  keyItem,
  activeModifiers,
  onKeyPress,
  onKeyDown,
  onKeyUp,
  compact,
  modifierMode,
  sizePreset = "default",
}: {
  keyItem: KeyboardKey;
  activeModifiers: string[];
  onKeyPress: (keyCode: string) => void;
  onKeyDown?: (keyCode: string) => void;
  onKeyUp?: (keyCode: string) => void;
  compact?: boolean;
  modifierMode: ModifierMode;
  sizePreset?: "default" | "compact75";
}) {
  const pointerIdRef = useRef<number | null>(null);
  const [pressed, setPressed] = useState(false);
  const isModifierKey = modifierKeyCodes.has(keyItem.keyCode);
  const useHoldPointerMode = modifierMode === "hold" && Boolean(onKeyDown) && Boolean(onKeyUp);
  const isCompact75Key = sizePreset === "compact75";

  useEffect(() => {
    return () => {
      if (pressed && useHoldPointerMode && onKeyUp) {
        onKeyUp(keyItem.keyCode);
      }
    };
  }, [keyItem.keyCode, onKeyUp, pressed, useHoldPointerMode]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    event.preventDefault();
    if (!useHoldPointerMode || pointerIdRef.current !== null || !onKeyDown) {
      return;
    }
    pointerIdRef.current = event.pointerId;
    setPressed(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    onKeyDown(keyItem.keyCode);
  };

  const releaseKey = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!useHoldPointerMode || pointerIdRef.current !== event.pointerId || !onKeyUp) {
      return;
    }
    event.preventDefault();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerIdRef.current = null;
    setPressed(false);
    onKeyUp(keyItem.keyCode);
  };

  return (
    <Button
      key={keyItem.keyCode}
      variant="key"
      widthUnits={keyItem.width * (isCompact75Key ? 1.12 : 1)}
      className={cn(
        "px-2 select-none touch-manipulation [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none] [-webkit-user-select:none]",
        isCompact75Key
          ? compact
            ? "h-14 rounded-xl"
            : "h-[4.2rem] rounded-2xl"
          : compact
            ? "h-12 rounded-xl"
            : "h-14 rounded-2xl",
      )}
      active={(isModifierKey && activeModifiers.includes(keyItem.keyCode)) || pressed}
      onClick={useHoldPointerMode ? undefined : () => onKeyPress(keyItem.keyCode)}
      onPointerDown={handlePointerDown}
      onPointerUp={releaseKey}
      onPointerCancel={releaseKey}
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      draggable={false}
    >
      <span className="pointer-events-none flex h-full w-full select-none flex-col items-start justify-between py-1">
        {keyItem.secondaryLabel ? (
          <span
            className={cn(
              "pointer-events-none select-none font-medium leading-none text-slate-400",
              isCompact75Key ? (compact ? "text-xs" : "text-[13px]") : compact ? "text-[10px]" : "text-[11px]",
            )}
          >
            {keyItem.secondaryLabel}
          </span>
        ) : (
          <span className="pointer-events-none select-none" />
        )}
        <span
          className={cn(
            "pointer-events-none w-full select-none text-center font-semibold leading-none text-slate-100",
            isCompact75Key ? (compact ? "text-sm" : "text-[15px]") : compact ? "text-[12px]" : "text-[13px]",
          )}
        >
          {keyItem.label}
        </span>
      </span>
    </Button>
  );
}

function KeyRow({
  keys,
  activeModifiers,
  onKeyPress,
  onKeyDown,
  onKeyUp,
  compact,
  modifierMode,
  gapClassName,
  sizePreset = "default",
}: {
  keys: KeyboardKey[];
  activeModifiers: string[];
  onKeyPress: (keyCode: string) => void;
  onKeyDown?: (keyCode: string) => void;
  onKeyUp?: (keyCode: string) => void;
  compact?: boolean;
  modifierMode: ModifierMode;
  gapClassName?: string;
  sizePreset?: "default" | "compact75";
}) {
  return (
    <div className={cn("flex", gapClassName ?? (compact ? "gap-2.5" : "gap-3"))}>
      {keys.map((keyItem) => (
        <KeyButton
          key={keyItem.keyCode}
          keyItem={keyItem}
          activeModifiers={activeModifiers}
          onKeyPress={onKeyPress}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          compact={compact}
          modifierMode={modifierMode}
          sizePreset={sizePreset}
        />
      ))}
    </div>
  );
}

export function KeyboardGrid({
  activeModifiers,
  onKeyPress,
  onKeyDown,
  onKeyUp,
  immersive = false,
  onToggleFullscreen,
  chromeHidden = false,
  layoutMode = "compact75",
  onLayoutModeChange,
  modifierMode = "combo",
  onModifierModeChange,
}: KeyboardGridProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const isCompact75 = layoutMode === "compact75";
  const isImmersiveSpread = immersive && chromeHidden;
  const compact75RowGapClass = isImmersiveSpread ? "gap-3" : immersive ? "gap-3" : "gap-2.5";
  const keyboardWidth = isCompact75 ? COMPACT_75_WIDTH : TKL_KEYBOARD_WIDTH;
  const keyboardHeight = isCompact75
    ? isImmersiveSpread
      ? COMPACT_75_HEIGHT_FULLSCREEN
      : COMPACT_75_HEIGHT
    : isImmersiveSpread
      ? TKL_KEYBOARD_HEIGHT_FULLSCREEN
      : TKL_KEYBOARD_HEIGHT;
  const layoutLabel = isCompact75 ? "75% 紧凑布局" : "标准 87 键布局";
  const layoutHint = isCompact75
    ? "更紧凑地保留功能键和方向键，适合手机横屏与小屏设备。"
    : "右侧为独立导航区与方向键区，手机全屏时会自动缩放到可操作大小。";
  const modifierHint =
    modifierMode === "hold"
      ? "按住模式：包括修饰键在内，所有键都是按下发 down、松开发 up。"
      : "组合键模式：先选中 Ctrl/Shift/Alt/Win，再点目标键会自动组合发送。";

  useEffect(() => {
    const node = containerRef.current;
    if (!node) {
      return;
    }

    const updateScale = () => {
      const availableWidth = Math.max(node.clientWidth - (immersive ? 8 : 24), 0);
      const availableHeight = Math.max(node.clientHeight - (chromeHidden ? 0 : 24), 0);
      const widthRatio = availableWidth > 0 ? availableWidth / keyboardWidth : 1;
      const heightRatio = immersive && availableHeight > 0 ? availableHeight / keyboardHeight : 1;
      const fitScale = Math.min(widthRatio, heightRatio);
      const maxScale = immersive ? 2.4 : 1;
      setScale(Math.max(0.35, Math.min(maxScale, fitScale)));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(node);
    window.addEventListener("orientationchange", updateScale);

    return () => {
      observer.disconnect();
      window.removeEventListener("orientationchange", updateScale);
    };
  }, [chromeHidden, immersive, keyboardHeight, keyboardWidth]);

  const stageStyle = useMemo(
    () => ({
      width: `${keyboardWidth}px`,
      transform: `scale(${scale})`,
      transformOrigin: "top left",
    }),
    [keyboardWidth, scale],
  );

  return (
    <Card
      className={cn(
        "overflow-hidden",
        immersive &&
          "flex h-full flex-col rounded-none border-none bg-slate-950/95 p-3 shadow-none backdrop-blur-none",
        immersive && chromeHidden && "bg-slate-950 p-0",
      )}
    >
      {!chromeHidden ? (
        <div className={cn("flex items-start justify-between gap-4", immersive ? "mb-3" : "mb-6")}>
          <div>
            <div className="mb-3 inline-flex rounded-2xl bg-cyan-300/10 p-2 text-cyan-200">
              <Keyboard className="h-5 w-5" />
            </div>
            <h2 className={cn("font-semibold text-white", immersive ? "text-base" : "text-lg")}>{layoutLabel}</h2>
            <p className={cn("mt-1 text-slate-400", immersive ? "text-xs" : "text-sm")}>
              {layoutHint}
            </p>
            {onLayoutModeChange ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {keyboardLayoutOptions.map((option) => (
                  <Button
                    key={option.id}
                    variant={layoutMode === option.id ? "primary" : "secondary"}
                    className="h-10 rounded-xl px-3 text-xs"
                    onClick={() => onLayoutModeChange(option.id)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            ) : null}
            {onModifierModeChange ? (
              <div className="mt-3">
                <p className="mb-2 text-xs text-slate-400">{modifierHint}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={modifierMode === "combo" ? "primary" : "secondary"}
                    className="h-10 rounded-xl px-3 text-xs"
                    onClick={() => onModifierModeChange("combo")}
                  >
                    组合键模式
                  </Button>
                  <Button
                    variant={modifierMode === "hold" ? "primary" : "secondary"}
                    className="h-10 rounded-xl px-3 text-xs"
                    onClick={() => onModifierModeChange("hold")}
                  >
                    按住模式
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
          {onToggleFullscreen ? (
            <Button variant="secondary" className="shrink-0" onClick={onToggleFullscreen}>
              {immersive ? <Minimize className="mr-2 h-4 w-4" /> : <Expand className="mr-2 h-4 w-4" />}
              {immersive ? "退出全屏" : "键盘全屏"}
            </Button>
          ) : null}
        </div>
      ) : null}

      <div
        ref={containerRef}
        className={cn(
          "rounded-[28px] border border-white/8 bg-[#06101f]/90",
          immersive ? "h-full flex-1 overflow-hidden p-2" : "overflow-x-auto p-4",
          immersive &&
            chromeHidden &&
            "flex h-full items-center justify-center rounded-none border-none bg-slate-950 p-0",
        )}
      >
        <div
          className={cn("relative", immersive && !chromeHidden && "mx-auto")}
          style={{
            height: `${keyboardHeight * scale}px`,
            width: `${keyboardWidth * scale}px`,
            minWidth: immersive && !chromeHidden ? "100%" : undefined,
          }}
        >
          <div style={stageStyle}>
            {isCompact75 ? (
              <div className={cn(isImmersiveSpread ? "space-y-7" : "space-y-5.5")}>
                <div className={cn("flex items-center", isImmersiveSpread ? "gap-6" : immersive ? "gap-6" : "gap-5")}>
                  {compact75FunctionKeyGroups.map((group, index) => (
                    <KeyRow
                      key={`compact-function-group-${index}`}
                      keys={group}
                      activeModifiers={activeModifiers}
                      onKeyPress={onKeyPress}
                      onKeyDown={onKeyDown}
                      onKeyUp={onKeyUp}
                      compact={immersive}
                      modifierMode={modifierMode}
                      gapClassName={compact75RowGapClass}
                      sizePreset="compact75"
                    />
                  ))}
                </div>
                <div className={cn(isImmersiveSpread ? "space-y-5" : "space-y-4")}>
                  {compact75KeyboardRows.map((row, index) => (
                    <KeyRow
                      key={`compact-main-row-${index}`}
                      keys={row}
                      activeModifiers={activeModifiers}
                      onKeyPress={onKeyPress}
                      onKeyDown={onKeyDown}
                      onKeyUp={onKeyUp}
                      compact={immersive}
                      modifierMode={modifierMode}
                      gapClassName={compact75RowGapClass}
                      sizePreset="compact75"
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className={cn(isImmersiveSpread ? "space-y-7" : "space-y-6")}>
                <div className={cn("flex items-center justify-between", isImmersiveSpread ? "gap-8" : "gap-7")}>
                  <div className={cn("flex items-center", isImmersiveSpread ? "gap-6" : "gap-5")}>
                    {functionKeyGroups.map((group, index) => (
                      <KeyRow
                        key={`function-group-${index}`}
                        keys={group}
                        activeModifiers={activeModifiers}
                        onKeyPress={onKeyPress}
                        onKeyDown={onKeyDown}
                        onKeyUp={onKeyUp}
                        compact={immersive}
                        modifierMode={modifierMode}
                      />
                    ))}
                  </div>
                  <KeyRow
                    keys={systemKeyGroup}
                    activeModifiers={activeModifiers}
                    onKeyPress={onKeyPress}
                    onKeyDown={onKeyDown}
                    onKeyUp={onKeyUp}
                    compact={immersive}
                    modifierMode={modifierMode}
                  />
                </div>

                <div className={cn("flex items-start", isImmersiveSpread ? "gap-8" : "gap-7")}>
                  <div className={cn(isImmersiveSpread ? "space-y-5" : "space-y-4")}>
                    {mainKeyboardRows.map((row, index) => (
                      <KeyRow
                        key={`main-row-${index}`}
                        keys={row}
                        activeModifiers={activeModifiers}
                        onKeyPress={onKeyPress}
                        onKeyDown={onKeyDown}
                        onKeyUp={onKeyUp}
                        compact={immersive}
                        modifierMode={modifierMode}
                      />
                    ))}
                  </div>

                  <div className="flex flex-col pt-0.5">
                    <div className={cn(isImmersiveSpread ? "space-y-5" : "space-y-4")}>
                      {navigationRows.map((row, index) => (
                        <KeyRow
                          key={`navigation-row-${index}`}
                          keys={row}
                          activeModifiers={activeModifiers}
                          onKeyPress={onKeyPress}
                          onKeyDown={onKeyDown}
                          onKeyUp={onKeyUp}
                          compact={immersive}
                          modifierMode={modifierMode}
                        />
                      ))}
                    </div>

                    <div
                      className={cn(
                        "flex flex-col items-center",
                        isImmersiveSpread
                          ? "mt-[5.95rem] gap-3"
                          : immersive
                            ? "mt-[4.8rem] gap-2"
                            : "mt-[5.35rem] gap-2.5",
                      )}
                    >
                      <div className={cn("flex items-center", immersive ? "gap-2.5" : "gap-3")}>
                        <div style={{ width: "3.6rem" }} />
                        <KeyRow
                          keys={arrowCluster.up}
                          activeModifiers={activeModifiers}
                          onKeyPress={onKeyPress}
                          onKeyDown={onKeyDown}
                          onKeyUp={onKeyUp}
                          compact={immersive}
                          modifierMode={modifierMode}
                        />
                      </div>
                      <KeyRow
                        keys={arrowCluster.down}
                        activeModifiers={activeModifiers}
                        onKeyPress={onKeyPress}
                        onKeyDown={onKeyDown}
                        onKeyUp={onKeyUp}
                        compact={immersive}
                        modifierMode={modifierMode}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
