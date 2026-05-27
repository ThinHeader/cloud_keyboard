import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import type { DeviceStatusPayload } from "@/types/protocol";

interface PairPanelProps {
  serverUrl: string;
  deviceId: string;
  activeModifiers: string[];
  sessionId: string;
  onlinePcClients: number;
  activeSessions: number;
  statusLoaded: boolean;
  devices: DeviceStatusPayload[];
  onServerUrlChange: (value: string) => void;
  onConnect: () => void;
  onPair: (pairCode: string) => void;
  onPairByCode: (pairCode: string) => void;
  onClearModifiers: () => void;
  onRefreshStatus: () => void;
}

export function PairPanel({
  serverUrl,
  deviceId,
  activeModifiers,
  sessionId,
  onlinePcClients,
  activeSessions,
  statusLoaded,
  devices,
  onServerUrlChange,
  onConnect,
  onPair,
  onPairByCode,
  onClearModifiers,
  onRefreshStatus,
}: PairPanelProps) {
  const [pairCode, setPairCode] = useState("");

  return (
    <Card className="h-full">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">配对与连接</h2>
          <p className="mt-1 text-sm text-slate-400">浏览器作为控制端，输入配对码绑定目标 Windows 设备。</p>
        </div>
        <Badge variant={sessionId ? "cyan" : "slate"}>{sessionId ? "会话已建立" : "会话未建立"}</Badge>
      </div>

      <div className="space-y-4">
        <div>
          <p className="mb-2 text-xs text-slate-400">WebSocket 地址</p>
          <Input value={serverUrl} onChange={(event) => onServerUrlChange(event.target.value)} />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <Button onClick={onConnect}>连接服务端</Button>
          <Button variant="secondary" onClick={onConnect}>
            重新连接
          </Button>
        </div>

        <div>
          <p className="mb-2 text-xs text-slate-400">配对码</p>
          <Input
            value={pairCode}
            maxLength={6}
            placeholder="输入 PC 显示的 6 位配对码"
            onChange={(event) => setPairCode(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                onPair(pairCode.trim());
              }
            }}
          />
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <Button onClick={() => onPair(pairCode.trim())}>发起配对</Button>
          <Button variant="secondary" onClick={onClearModifiers}>
            清空修饰键
          </Button>
        </div>

        <div className="grid gap-3 rounded-3xl border border-cyan-300/10 bg-cyan-300/[0.04] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400">服务端状态</p>
              <p className="mt-1 text-sm font-medium text-white">
                在线 PC {onlinePcClients} 台 · 活跃会话 {activeSessions} 个
              </p>
            </div>
            <Button variant="secondary" onClick={onRefreshStatus}>
              刷新状态
            </Button>
          </div>

          <div className="space-y-3">
            <p className="text-xs text-slate-400">在线 Windows 设备</p>
            {statusLoaded && devices.length > 0 ? (
              devices.map((device) => (
                <div
                  key={device.device_id}
                  className="rounded-2xl border border-white/8 bg-black/20 p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{device.device_name}</p>
                      <p className="mt-1 truncate text-xs text-slate-400">{device.device_id}</p>
                    </div>
                    <Badge variant={device.session_id ? "blue" : "cyan"}>
                      {device.session_id ? "已占用" : "可配对"}
                    </Badge>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-300">
                    <span>配对码: {device.pair_code || "待分配"}</span>
                    {device.pair_code_expires_in_sec ? (
                      <span>剩余 {device.pair_code_expires_in_sec} 秒</span>
                    ) : null}
                    {device.peer_name ? <span>当前控制端: {device.peer_name}</span> : null}
                  </div>
                  <div className="mt-3">
                    <Button
                      className="w-full"
                      variant={device.session_id ? "secondary" : "primary"}
                      disabled={!device.pair_code || Boolean(device.session_id)}
                      onClick={() => {
                        if (device.pair_code) {
                          setPairCode(device.pair_code);
                          onPairByCode(device.pair_code);
                        }
                      }}
                    >
                      {device.session_id ? "设备忙碌中" : "一键配对"}
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-white/10 bg-black/20 p-4 text-sm text-slate-400">
                {statusLoaded ? "当前没有在线 Windows 设备。" : "等待读取服务端状态。"}
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-3 rounded-3xl border border-white/8 bg-black/20 p-4">
          <div>
            <p className="text-xs text-slate-400">控制端 ID</p>
            <p className="mt-1 break-all text-sm font-medium text-white">{deviceId}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">已激活修饰键</p>
            <p className="mt-1 text-sm font-medium text-white">
              {activeModifiers.length > 0 ? activeModifiers.join(", ") : "无"}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
