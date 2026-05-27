import { create } from "zustand";
import { keyboardLayout, modifierKeyCodes } from "@/data/keyboardLayout";
import type {
  AckPayload,
  DeviceStatusPayload,
  Envelope,
  ErrorPayload,
  KeyEventPayload,
  PairStatePayload,
  PairResultPayload,
  RegisterOkPayload,
  RegisterPayload,
  ServerStatusPayload,
  SessionClosedPayload,
} from "@/types/protocol";
import type { FeedItem } from "@/types/keyboard";
import { getWebDeviceId } from "@/utils/deviceId";

type ConnectionStatus = "未连接" | "连接中" | "已连接" | "已断开" | "错误";
let heartbeatTimer: number | null = null;
let statusPollTimer: number | null = null;

interface KeyboardState {
  socket: WebSocket | null;
  deviceId: string;
  serverUrl: string;
  connectionStatus: ConnectionStatus;
  sessionId: string;
  targetId: string;
  targetName: string;
  lastResult: string;
  activeModifiers: string[];
  feed: FeedItem[];
  heartbeatIntervalMs: number;
  onlinePcClients: number;
  activeSessions: number;
  devices: DeviceStatusPayload[];
  statusLoaded: boolean;
  setServerUrl: (value: string) => void;
  connect: () => void;
  pair: (pairCode: string) => void;
  pairByCode: (pairCode: string) => void;
  toggleModifier: (keyCode: string) => void;
  clearModifiers: () => void;
  sendKeyTap: (keyCode: string) => void;
  refreshStatus: () => Promise<void>;
}

const MAX_FEED_ITEMS = 12;

function createFeedItem(
  title: string,
  description: string,
  level: FeedItem["level"] = "info",
): FeedItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    description,
    level,
    createdAt: new Date().toLocaleTimeString(),
  };
}

function pushFeed(get: () => KeyboardState, title: string, description: string, level: FeedItem["level"] = "info") {
  const current = get().feed;
  return [createFeedItem(title, description, level), ...current].slice(0, MAX_FEED_ITEMS);
}

function defaultServerUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}

function webDeviceName() {
  return `Web-${navigator.platform || "Browser"}`;
}

function clearTimers() {
  if (heartbeatTimer !== null) {
    window.clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (statusPollTimer !== null) {
    window.clearInterval(statusPollTimer);
    statusPollTimer = null;
  }
}

function startHeartbeat(get: () => KeyboardState) {
  if (heartbeatTimer !== null) {
    window.clearInterval(heartbeatTimer);
  }
  heartbeatTimer = window.setInterval(() => {
    const socket = get().socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }
    const message: Envelope = {
      type: "ping",
      request_id: `ping-${Date.now()}`,
      source_id: get().deviceId,
      timestamp: Date.now(),
      payload: {},
    };
    socket.send(JSON.stringify(message));
  }, get().heartbeatIntervalMs);
}

async function loadServerStatus(set: (partial: Partial<KeyboardState>) => void) {
  try {
    const response = await fetch("/api/status");
    if (!response.ok) {
      throw new Error(`status ${response.status}`);
    }
    const payload = (await response.json()) as ServerStatusPayload;
    const pcDevices = payload.devices.filter((device) => device.client_type === "pc");
    set({
      devices: pcDevices,
      onlinePcClients: payload.online_pc_clients,
      activeSessions: payload.active_sessions,
      statusLoaded: true,
    });
  } catch {
    set({
      statusLoaded: false,
    });
  }
}

function startStatusPolling(set: (partial: Partial<KeyboardState>) => void) {
  if (statusPollTimer !== null) {
    window.clearInterval(statusPollTimer);
  }
  loadServerStatus(set);
  statusPollTimer = window.setInterval(() => {
    void loadServerStatus(set);
  }, 5000);
}

function handleMessage(message: Envelope, set: (partial: Partial<KeyboardState>) => void, get: () => KeyboardState) {
  if (message.type === "register_ok") {
    const payload = message.payload as unknown as RegisterOkPayload;
    set({
      heartbeatIntervalMs: payload.heartbeat_interval_ms || 15000,
      feed: pushFeed(get, "连接", "网页控制端注册成功。", "success"),
    });
    startHeartbeat(get);
    startStatusPolling(set);
    return;
  }

  if (message.type === "pair_result") {
    const payload = message.payload as unknown as PairResultPayload;
    set({
      sessionId: payload.session_id,
      targetId: payload.target_id,
      targetName: payload.target_name,
      feed: pushFeed(get, "配对", `已绑定目标设备 ${payload.target_name}`, "success"),
      lastResult: "已配对",
    });
    void loadServerStatus(set);
    return;
  }

  if (message.type === "ack") {
    const payload = message.payload as unknown as AckPayload;
    set({
      lastResult: payload.success ? "发送成功" : "发送失败",
      feed: pushFeed(get, "ACK", payload.message, payload.success ? "success" : "error"),
    });
    return;
  }

  if (message.type === "pair_state") {
    const payload = message.payload as unknown as PairStatePayload;
    set({
      lastResult: payload.state === "paired" ? "目标已配对" : "目标已释放",
    });
    void loadServerStatus(set);
    return;
  }

  if (message.type === "session_closed") {
    const payload = message.payload as unknown as SessionClosedPayload;
    set({
      sessionId: "",
      targetId: "",
      targetName: "未配对",
      lastResult: "会话已关闭",
      feed: pushFeed(
        get,
        "会话",
        `会话已关闭：${payload.peer_name || payload.peer_id || payload.reason}`,
        "error",
      ),
    });
    void loadServerStatus(set);
    return;
  }

  if (message.type === "error") {
    const payload = message.payload as unknown as ErrorPayload;
    set({
      lastResult: "错误",
      feed: pushFeed(get, "错误", `${payload.code} ${payload.message}`, "error"),
    });
    void loadServerStatus(set);
  }
}

export const useKeyboardStore = create<KeyboardState>((set, get) => ({
  socket: null,
  deviceId: getWebDeviceId(),
  serverUrl: defaultServerUrl(),
  connectionStatus: "未连接",
  sessionId: "",
  targetId: "",
  targetName: "未配对",
  lastResult: "等待操作",
  activeModifiers: [],
  feed: [createFeedItem("系统", "React 控制台已加载，等待连接服务端。")],
  heartbeatIntervalMs: 15000,
  onlinePcClients: 0,
  activeSessions: 0,
  devices: [],
  statusLoaded: false,
  setServerUrl: (value) => set({ serverUrl: value }),
  refreshStatus: async () => {
    await loadServerStatus(set);
  },
  connect: () => {
    const serverUrl = get().serverUrl.trim();
    if (!serverUrl) {
      set({
        connectionStatus: "错误",
        feed: pushFeed(get, "错误", "WebSocket 地址不能为空。", "error"),
      });
      return;
    }

    get().socket?.close();
    clearTimers();
    set({ connectionStatus: "连接中" });

    const socket = new WebSocket(serverUrl);
    socket.onopen = () => {
      const registerMessage: Envelope<RegisterPayload> = {
        type: "register",
        request_id: `register-${Date.now()}`,
        timestamp: Date.now(),
        payload: {
          client_type: "web",
          device_id: get().deviceId,
          device_name: webDeviceName(),
          platform: "web",
          app_version: "0.1.0",
        },
      };

      set({
        socket,
        connectionStatus: "已连接",
        feed: pushFeed(get, "连接", `已连接到 ${serverUrl}`, "success"),
      });
      socket.send(JSON.stringify(registerMessage));
    };

    socket.onmessage = (event) => {
      handleMessage(JSON.parse(event.data) as Envelope, set, get);
    };

    socket.onclose = () => {
      set({
        socket: null,
        connectionStatus: "已断开",
        sessionId: "",
        targetId: "",
        targetName: "未配对",
        feed: pushFeed(get, "连接", "服务端连接已关闭。"),
      });
      clearTimers();
    };

    socket.onerror = () => {
      set({
        connectionStatus: "错误",
        feed: pushFeed(get, "错误", "WebSocket 连接出错。", "error"),
      });
    };
  },
  pairByCode: (pairCode) => {
    get().pair(pairCode);
  },
  pair: (pairCode) => {
    if (!get().socket || get().socket?.readyState !== WebSocket.OPEN) {
      set({
        feed: pushFeed(get, "错误", "请先连接服务端。", "error"),
      });
      return;
    }

    const message: Envelope = {
      type: "pair_request",
      request_id: `pair-${Date.now()}`,
      source_id: get().deviceId,
      timestamp: Date.now(),
      payload: {
        pair_code: pairCode,
      },
    };
    get().socket?.send(JSON.stringify(message));
    set({
      feed: pushFeed(get, "配对", `已发送配对请求 ${pairCode}`),
    });
  },
  toggleModifier: (keyCode) => {
    const current = new Set(get().activeModifiers);
    if (!modifierKeyCodes.has(keyCode)) {
      return;
    }
    if (current.has(keyCode)) {
      current.delete(keyCode);
    } else {
      current.add(keyCode);
    }
    set({ activeModifiers: Array.from(current) });
  },
  clearModifiers: () => set({ activeModifiers: [] }),
  sendKeyTap: (keyCode) => {
    const socket = get().socket;
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      set({
        feed: pushFeed(get, "错误", "当前连接不可用。", "error"),
      });
      return;
    }
    if (!get().sessionId || !get().targetId) {
      set({
        feed: pushFeed(get, "错误", "请先完成配对。", "error"),
      });
      return;
    }

    if (modifierKeyCodes.has(keyCode)) {
      get().toggleModifier(keyCode);
      return;
    }

    const payload: KeyEventPayload = {
      event_type: "key_tap",
      key_code: keyCode,
      modifiers: get().activeModifiers,
      repeat: false,
    };

    const message: Envelope<KeyEventPayload> = {
      type: "key_event",
      request_id: `key-${Date.now()}-${keyCode}`,
      session_id: get().sessionId,
      source_id: get().deviceId,
      target_id: get().targetId,
      timestamp: Date.now(),
      payload,
    };

    socket.send(JSON.stringify(message));
    set({
      feed: pushFeed(get, "发送", `已发送 ${[...payload.modifiers, keyCode].join(" + ")}`),
      activeModifiers: [],
    });
  },
}));

export const supportedKeyCount = keyboardLayout.length;
