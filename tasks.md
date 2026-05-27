# 云键盘开发任务拆分

## 1. 当前目标

当前项目以以下三部分为执行基线：

1. `web`：React 网页控制端
2. `server`：Go 服务端
3. `pc-client`：Go Windows 客户端

## 2. 里程碑

### M1 协议与架构统一

目标：

1. 固定 `web + server + pc-client` 的协议模型
2. 清理旧的 React Native / Rust 文档基线
3. 统一键位命名与状态字段

任务：

1. 更新 `spec.md`
2. 更新 `protocol.md`
3. 更新 `tasks.md`
4. 对齐网页 `protocol.ts`、Go 服务端、Go 客户端消息结构

交付标准：

1. 文档与代码字段一致
2. 前后端对 `web` / `pc` 身份理解一致

### M2 Go 服务端完成

目标：

1. 提供可运行的 Go 中转服务
2. 与网页和 PC 客户端协议兼容

任务：

1. 完成 `server/go.mod`
2. 完成 `server/main.go`
3. 实现 `/ws`
4. 实现 `/api/status`
5. 实现 `/healthz`
6. 实现在线设备表、配对码表、会话表
7. 实现 `register`
8. 实现 `pair_request`
9. 实现 `key_event`
10. 实现 `ack`
11. 实现 `ping/pong`
12. 实现断线清理与重新发码

交付标准：

1. Go 服务端可编译
2. PC 上线后可拿到配对码
3. 网页可查询在线设备与会话

### M3 Go Windows PC 客户端完成

目标：

1. Go 客户端替代旧 Rust 客户端
2. 支持 Windows 键盘注入与自动重连

任务：

1. 完成 `pc-client/go.mod`
2. 完成 `main.go`
3. 完成 `config.go`
4. 完成 `protocol.go`
5. 完成 `client.go`
6. 完成 `input_windows.go`
7. 完成 `keymap_windows.go`
8. 实现设备 ID 持久化
9. 实现自动重连和心跳
10. 实现配对码、配对状态和 ACK

交付标准：

1. Go PC 客户端可编译
2. 启动后能注册并收到 `pair_code_issued`
3. 注入成功时返回 `ack.success=true`

### M4 网页控制端完成

目标：

1. 网页提供标准 87 键远程控制能力
2. 用户可直接在网页中完成设备选择和配对

任务：

1. 保持 React + TypeScript 工程可运行
2. 修正标准 87 键 TKL 布局
3. 补全上档字符显示
4. 实现在线设备列表和一键配对
5. 实现 ACK、错误、事件日志显示
6. 实现全屏和横屏适配
7. 实现状态轮询与 WebSocket 心跳

交付标准：

1. 网页可看到在线 PC
2. 配对后键盘可发送按键
3. 手机横屏全屏下仍可操作

### M5 三端联调

目标：

1. Go 服务端、Go PC 客户端、React 网页真正打通
2. 完成最小可用闭环验证

任务：

1. 验证注册流程
2. 验证配对流程
3. 验证 `key_event -> ack`
4. 验证断开后重新发配对码
5. 验证 `/api/status` 在线状态
6. 记录手测链路

交付标准：

1. 网页配对成功
2. PC 收到 `pair_state=paired`
3. 网页发送 `KeyA` 可收到 `ack.success=true`

## 3. 按端拆分

### 3.1 `server`

P0：

1. WebSocket 接入
2. 注册流程
3. 配对码发放
4. 会话映射
5. 键盘事件转发
6. ACK 回传
7. 状态接口

P1：

1. 更完整的鉴权
2. 请求限流
3. 更详细日志
4. 会话超时策略

### 3.2 `pc-client`

P0：

1. 配置加载
2. 自动重连
3. 心跳
4. 配对码接收
5. 键值映射
6. 键盘注入
7. ACK 回传

P1：

1. `SendInput` 升级替代 `keybd_event`
2. 本地日志文件
3. 托盘或 GUI 壳

### 3.3 `web`

P0：

1. 87 键布局
2. 配对面板
3. 在线设备列表
4. WebSocket 连接
5. 组合键与修饰键
6. 全屏模式
7. 状态反馈

P1：

1. 更丰富的快捷键预设
2. 多主题
3. 触控优化

## 4. 代码级清单

### 4.1 `server`

1. `go.mod`
2. `main.go`

### 4.2 `pc-client`

1. `go.mod`
2. `main.go`
3. `config.go`
4. `protocol.go`
5. `client.go`
6. `input_windows.go`
7. `keymap_windows.go`

### 4.3 `web`

1. `src/pages/Home.tsx`
2. `src/components/KeyboardGrid.tsx`
3. `src/components/PairPanel.tsx`
4. `src/store/useKeyboardStore.ts`
5. `src/data/keyboardLayout.ts`
6. `src/types/protocol.ts`

## 5. 手工联调清单

### 5.1 服务端

1. `GET /healthz` 返回 `ok`
2. `GET /api/status` 返回 JSON
3. PC 连接后状态接口出现在线设备和配对码

### 5.2 配对

1. 网页注册成功
2. 输入正确配对码后返回 `pair_result.success=true`
3. PC 收到 `pair_state=paired`

### 5.3 按键

1. 发送 `KeyA`
2. 发送 `Enter`
3. 发送 `Backspace`
4. 发送方向键
5. 发送 `Ctrl + C`
6. 发送 `Ctrl + V`

## 6. 风险项

1. 某些系统级快捷键可能无法完全注入
2. `keybd_event` 在复杂组合键上稳定性不如 `SendInput`
3. 公网部署前还缺少鉴权和 TLS
4. 不同移动浏览器的全屏与横屏策略可能不一致

## 7. 当前建议顺序

1. 固定 Go 协议基线
2. 保证 Go 服务端和 Go PC 客户端稳定运行
3. 完成网页状态和配对闭环
4. 补充更多组合键与输入注入兼容性
