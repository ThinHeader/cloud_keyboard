import { Activity, Link2, MonitorSmartphone, Radio } from "lucide-react";
import { Card } from "@/components/ui/Card";
import type { ModifierMode } from "@/store/useKeyboardStore";

interface StatusSummaryProps {
  connectionStatus: string;
  targetName: string;
  lastResult: string;
  keyCount: number;
  modifierMode: ModifierMode;
}

export function StatusSummary({
  connectionStatus,
  targetName,
  lastResult,
  keyCount,
  modifierMode,
}: StatusSummaryProps) {
  const items = [
    { label: "连接状态", value: connectionStatus, icon: Link2 },
    { label: "目标设备", value: targetName, icon: MonitorSmartphone },
    { label: "最近结果", value: lastResult, icon: Activity },
    { label: "修饰模式", value: modifierMode === "hold" ? "按住模式" : "组合键模式", icon: Radio },
    { label: "可用键位", value: `${keyCount} 键`, icon: Radio },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="rounded-3xl p-4">
            <div className="mb-3 inline-flex rounded-2xl bg-white/5 p-2 text-cyan-200">
              <Icon className="h-5 w-5" />
            </div>
            <p className="text-xs text-slate-400">{item.label}</p>
            <p className="mt-2 text-lg font-semibold text-white">{item.value}</p>
          </Card>
        );
      })}
    </div>
  );
}
