import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { FeedItem } from "@/types/keyboard";

interface EventFeedProps {
  items: FeedItem[];
}

export function EventFeed({ items }: EventFeedProps) {
  return (
    <Card className="h-full">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">事件反馈</h2>
          <p className="mt-1 text-sm text-slate-400">显示连接、配对、ACK 与错误信息。</p>
        </div>
        <Badge variant="blue">实时日志</Badge>
      </div>

      <div className="grid max-h-[26rem] gap-3 overflow-auto pr-1">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-3xl border border-white/8 bg-white/[0.03] p-4"
          >
            <p className="text-xs text-slate-500">{item.createdAt}</p>
            <p className="mt-2 font-semibold text-white">{item.title}</p>
            <p className={item.level === "error" ? "mt-1 text-sm text-rose-300" : "mt-1 text-sm text-slate-300"}>
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}
