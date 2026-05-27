export type ClientType = "web" | "pc";

export interface Envelope<T = Record<string, unknown>> {
  type: string;
  request_id?: string;
  session_id?: string;
  source_id?: string;
  target_id?: string;
  timestamp?: number;
  payload: T;
}

export interface RegisterPayload {
  client_type: ClientType;
  device_id: string;
  device_name: string;
  platform: "web" | "windows";
  app_version: string;
}

export interface RegisterOkPayload {
  device_id: string;
  client_type: ClientType;
  heartbeat_interval_ms: number;
  session_resume_supported: boolean;
}

export interface PairRequestPayload {
  pair_code: string;
}

export interface PairResultPayload {
  success: boolean;
  session_id: string;
  target_id: string;
  target_name: string;
}

export interface KeyEventPayload {
  event_type: "key_down" | "key_up" | "key_tap";
  key_code: string;
  modifiers: string[];
  repeat: boolean;
}

export interface MouseEventPayload {
  event_type: "move" | "click" | "button_down" | "button_up" | "wheel";
  button?: "left" | "right" | "middle";
  dx?: number;
  dy?: number;
  wheel_x?: number;
  wheel_y?: number;
}

export interface AckPayload {
  success: boolean;
  message: string;
}

export interface ErrorPayload {
  code: number;
  message: string;
}

export interface PairStatePayload {
  state: string;
  web_id?: string;
  web_name?: string;
}

export interface SessionClosedPayload {
  reason: string;
  peer_id?: string;
  peer_name?: string;
}

export interface DeviceStatusPayload {
  device_id: string;
  device_name: string;
  client_type: ClientType;
  pair_code?: string | null;
  pair_code_expires_in_sec?: number | null;
  session_id?: string | null;
  peer_id?: string | null;
  peer_name?: string | null;
}

export interface SessionStatusPayload {
  session_id: string;
  web_device_id: string;
  web_device_name?: string | null;
  pc_device_id: string;
  pc_device_name?: string | null;
}

export interface ServerStatusPayload {
  server_time_ms: number;
  online_web_clients: number;
  online_pc_clients: number;
  active_sessions: number;
  devices: DeviceStatusPayload[];
  sessions: SessionStatusPayload[];
}
