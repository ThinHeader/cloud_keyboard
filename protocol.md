# 云键盘通信协议

## 1. 适用范围

本文档描述当前网页云键盘方案的实际协议基线：

1. React 网页控制端
2. Go WebSocket/HTTP 服务端
3. Go Windows PC 客户端

## 2. 连接约定

### 2.1 WebSocket

1. 开发环境：`ws://host:port/ws`
2. 生产环境：`wss://host:port/ws`
3. 统一使用 UTF-8 JSON 文本帧

### 2.2 HTTP 接口

1. `GET /api/status`：获取在线设备与会话快照
2. `GET /healthz`：健康检查

## 3. 通用消息模型

所有 WebSocket 消息统一使用以下外层结构：

```json
{
  "type": "register",
  "request_id": "request-id",
  "session_id": "session-id",
  "source_id": "sender-device-id",
  "target_id": "target-device-id",
  "timestamp": 1710000000000,
  "payload": {}
}
```

字段说明：

1. `type`：消息类型
2. `request_id`：请求与响应关联 ID
3. `session_id`：已配对会话 ID
4. `source_id`：发送方设备 ID
5. `target_id`：目标设备 ID
6. `timestamp`：毫秒时间戳
7. `payload`：业务负载

## 4. 身份模型

### 4.1 client_type

当前仅允许：

1. `web`
2. `pc`

### 4.2 会话规则

1. 一个 `web` 同时只能控制一台 `pc`
2. 一台 `pc` 同时只能被一个 `web` 控制
3. `session_id` 由服务端生成
4. 无有效会话时，`key_event` 必须被拒绝

## 5. 消息类型

### 5.1 客户端到服务端

1. `register`
2. `pair_request`
3. `key_event`
4. `ack`
5. `ping`

### 5.2 服务端到客户端

1. `register_ok`
2. `pair_code_issued`
3. `pair_result`
4. `pair_state`
5. `session_closed`
6. `ack`
7. `error`
8. `pong`

## 6. 注册流程

### 6.1 register

网页和 PC 首次连接后都必须发送 `register`。

```json
{
  "type": "register",
  "request_id": "register-1",
  "timestamp": 1710000000000,
  "payload": {
    "client_type": "pc",
    "device_id": "pc-123",
    "device_name": "Office-PC",
    "platform": "windows",
    "app_version": "0.1.0"
  }
}
```

网页注册示例：

```json
{
  "type": "register",
  "request_id": "register-web-1",
  "timestamp": 1710000000000,
  "payload": {
    "client_type": "web",
    "device_id": "web-123",
    "device_name": "Web-Chrome",
    "platform": "web",
    "app_version": "0.1.0"
  }
}
```

### 6.2 register_ok

```json
{
  "type": "register_ok",
  "request_id": "register-1",
  "source_id": "server",
  "target_id": "pc-123",
  "timestamp": 1710000000100,
  "payload": {
    "device_id": "pc-123",
    "client_type": "pc",
    "heartbeat_interval_ms": 15000,
    "session_resume_supported": false
  }
}
```

## 7. 配对流程

### 7.1 pair_code_issued

PC 注册成功后，服务端为其下发配对码：

```json
{
  "type": "pair_code_issued",
  "source_id": "server",
  "target_id": "pc-123",
  "timestamp": 1710000000200,
  "payload": {
    "pair_code": "483921",
    "expires_in_sec": 300
  }
}
```

### 7.2 pair_request

网页使用配对码发起绑定：

```json
{
  "type": "pair_request",
  "request_id": "pair-1",
  "source_id": "web-123",
  "timestamp": 1710000001000,
  "payload": {
    "pair_code": "483921"
  }
}
```

### 7.3 pair_result

服务端返回给网页：

```json
{
  "type": "pair_result",
  "request_id": "pair-1",
  "session_id": "session-123",
  "source_id": "server",
  "target_id": "web-123",
  "timestamp": 1710000001100,
  "payload": {
    "success": true,
    "session_id": "session-123",
    "target_id": "pc-123",
    "target_name": "Office-PC"
  }
}
```

服务端同时通知 PC：

```json
{
  "type": "pair_state",
  "session_id": "session-123",
  "source_id": "server",
  "target_id": "pc-123",
  "timestamp": 1710000001100,
  "payload": {
    "state": "paired",
    "web_id": "web-123",
    "web_name": "Web-Chrome"
  }
}
```

## 8. 按键事件

### 8.1 key_event

网页发送，服务端校验后转发给 PC：

```json
{
  "type": "key_event",
  "request_id": "key-1",
  "session_id": "session-123",
  "source_id": "web-123",
  "timestamp": 1710000002000,
  "payload": {
    "event_type": "key_tap",
    "key_code": "KeyA",
    "modifiers": [],
    "repeat": false
  }
}
```

`payload` 字段说明：

1. `event_type`：`key_down` | `key_up` | `key_tap`
2. `key_code`：Web `KeyboardEvent.code` 风格键值
3. `modifiers`：修饰键数组
4. `repeat`：是否为重复事件

### 8.2 关键校验规则

1. `web` 必须已注册
2. 必须携带有效 `session_id`
3. 会话中的 `web_device_id` 必须等于当前连接设备
4. 目标 PC 在线时才允许转发

## 9. ACK

PC 执行按键后必须回 ACK，服务端原样转发回网页：

```json
{
  "type": "ack",
  "request_id": "key-1",
  "session_id": "session-123",
  "source_id": "pc-123",
  "target_id": "web-123",
  "timestamp": 1710000002100,
  "payload": {
    "success": true,
    "message": "ok"
  }
}
```

规则：

1. `request_id` 与原始 `key_event` 一致
2. `success=true` 表示 PC 注入成功
3. `success=false` 时 `message` 应包含失败原因

## 10. 错误消息

```json
{
  "type": "error",
  "request_id": "pair-1",
  "source_id": "server",
  "target_id": "web-123",
  "timestamp": 1710000001200,
  "payload": {
    "code": 1002,
    "message": "invalid pair code"
  }
}
```

当前错误码：

1. `1001`：未注册
2. `1002`：配对码无效
3. `1003`：配对码过期
4. `1004`：目标设备离线
5. `1005`：未授权会话
6. `1006`：消息格式错误
7. `1007`：设备忙

## 11. 心跳

客户端发送：

```json
{
  "type": "ping",
  "request_id": "ping-1",
  "source_id": "pc-123",
  "timestamp": 1710000010000,
  "payload": {}
}
```

服务端回复：

```json
{
  "type": "pong",
  "request_id": "ping-1",
  "session_id": "",
  "source_id": "server",
  "target_id": "pc-123",
  "timestamp": 1710000010010,
  "payload": {}
}
```

## 12. 断开与状态变化

### 12.1 pair_state

PC 端接收配对状态变化：

```json
{
  "type": "pair_state",
  "session_id": "session-123",
  "source_id": "server",
  "target_id": "pc-123",
  "timestamp": 1710000020100,
  "payload": {
    "state": "unpaired"
  }
}
```

`state` 当前支持：

1. `paired`
2. `unpaired`

### 12.2 session_closed

当目标 PC 离线时，服务端通知网页：

```json
{
  "type": "session_closed",
  "session_id": "session-123",
  "source_id": "server",
  "target_id": "web-123",
  "timestamp": 1710000020200,
  "payload": {
    "reason": "target_offline",
    "peer_id": "pc-123",
    "peer_name": "Office-PC"
  }
}
```

## 13. 状态接口

### 13.1 `GET /api/status`

返回服务端状态快照：

```json
{
  "server_time_ms": 1710000000000,
  "online_web_clients": 1,
  "online_pc_clients": 1,
  "active_sessions": 1,
  "devices": [
    {
      "device_id": "pc-123",
      "device_name": "Office-PC",
      "client_type": "pc",
      "pair_code": "483921",
      "pair_code_expires_in_sec": 300,
      "session_id": "session-123",
      "peer_id": "web-123",
      "peer_name": "Web-Chrome"
    }
  ],
  "sessions": [
    {
      "session_id": "session-123",
      "web_device_id": "web-123",
      "web_device_name": "Web-Chrome",
      "pc_device_id": "pc-123",
      "pc_device_name": "Office-PC"
    }
  ]
}
```

### 13.2 `GET /healthz`

成功时返回纯文本：

```text
ok
```
