# 云键盘项目 Spec

## 1. 项目概述

Cloud Keyboard 当前采用三段式架构：

1. `web`：React 网页控制端，提供标准 87 键布局与状态面板
2. `server`：Go WebSocket/HTTP 中转服务
3. `pc-client`：Go Windows 客户端，连接服务端并执行本机键盘注入

目标是让用户在浏览器中打开网页键盘，通过配对码连接在线 Windows 设备，并将按键事件通过服务端中转到目标 PC。

## 2. 当前范围

### 2.1 In Scope

1. Windows PC 客户端
2. React 网页控制端
3. Go 服务端
4. 标准 87 键 TKL 布局
5. 设备注册、配对码、会话管理
6. `key_tap`、`key_down`、`key_up`
7. ACK、错误回传、心跳、自动重连
8. 状态查询接口与网页在线设备展示
9. 手机横屏全屏使用的网页模式

### 2.2 Out Of Scope

1. React Native App
2. Android 原生客户端
3. 鼠标控制
4. 文件传输
5. 屏幕画面回传
6. 多控制端同时操作同一台 PC

## 3. 系统角色

### 3.1 网页控制端

职责：

1. 渲染标准 87 键布局
2. 建立 WebSocket 连接并注册为 `web`
3. 调用 `/api/status` 拉取在线设备状态
4. 通过配对码与目标 PC 建立会话
5. 发送键盘事件并展示 ACK / 错误反馈
6. 适配桌面端与手机横屏全屏操作

### 3.2 Go 服务端

职责：

1. 提供 `/ws` WebSocket 接入
2. 提供 `/api/status` 与 `/healthz`
3. 维护在线设备、配对码、会话映射
4. 校验注册、配对、按键、ACK、心跳消息
5. 中转 `web -> pc` 的 `key_event`
6. 中转 `pc -> web` 的 `ack`
7. 在会话断开后重新为 PC 下发配对码

### 3.3 Go Windows PC 客户端

职责：

1. 启动后连接服务端并注册为 `pc`
2. 持久化设备 ID 与设备名称
3. 接收配对码和配对状态
4. 接收键盘事件并映射到 Windows 键值
5. 注入本机键盘输入
6. 返回 ACK 并保持心跳
7. 断线后自动重连

## 4. 核心流程

### 4.1 设备上线

1. Windows PC 客户端连接 `/ws`
2. 发送 `register`
3. 服务端返回 `register_ok`
4. 服务端为该 PC 生成 `pair_code_issued`
5. 网页控制端连接 `/ws` 并注册为 `web`
6. 网页从 `/api/status` 看到在线 PC 与配对码

### 4.2 配对

1. 网页输入或点击某台在线设备的配对码
2. 网页发送 `pair_request`
3. 服务端校验配对码、在线状态、占用状态
4. 服务端创建 `session_id`
5. 网页收到 `pair_result`
6. PC 收到 `pair_state=paired`

### 4.3 发送按键

1. 网页发送 `key_event`
2. 服务端校验 `session_id`
3. 服务端将事件转发给目标 PC
4. PC 执行本地按键注入
5. PC 返回 `ack`
6. 服务端把 `ack` 回传网页

### 4.4 断线恢复

1. PC 客户端断开后自动重连
2. 网页端连接断开后重新注册
3. 旧会话失效后，服务端给 PC 重新分配配对码
4. 网页刷新状态后重新配对

## 5. 功能要求

### 5.1 网页控制端

1. 展示标准 87 键布局，包含功能区、主键区、导航区、方向键区
2. 显示上档字符，例如 `~ ! @ # ￥ % …… & * ( )`
3. 支持修饰键锁定和组合键发送
4. 展示连接状态、会话状态、在线设备、配对码
5. 支持全屏模式与横屏使用
6. 支持显示 ACK、错误、最近事件日志

### 5.2 服务端

1. 支持 `register`、`pair_request`、`key_event`、`ack`、`ping`
2. 区分 `web` 与 `pc` 两类客户端
3. 为在线 PC 维护唯一有效配对码
4. 限制一个 `web` 只能控制一个 `pc`
5. 限制一个 `pc` 同时只能被一个 `web` 控制
6. 提供快照状态接口给网页面板使用
7. 在客户端断开时清理配对码与会话

### 5.3 Windows PC 客户端

1. 支持常用字母、数字、功能键、方向键、编辑键、修饰键映射
2. 支持 `key_tap`、`key_down`、`key_up`
3. 支持组合键按下与释放顺序
4. 失败时返回 `ack.success=false`
5. 持续心跳并在异常断线后重连

## 6. 非功能要求

1. 局域网下单次按键目标延迟小于 100ms
2. 心跳周期默认 15 秒
3. 配对码默认有效期 5 分钟
4. 生产环境默认使用 `wss`
5. 服务端至少提供健康检查与状态接口
6. PC 客户端应在无管理员权限时给出可诊断错误

## 7. 技术栈

### 7.1 网页端

1. React
2. TypeScript
3. Zustand
4. Tailwind CSS
5. Vite

### 7.2 服务端

1. Go
2. `github.com/gorilla/websocket`
3. 标准库 `net/http`

### 7.3 PC 客户端

1. Go
2. `github.com/gorilla/websocket`
3. `github.com/google/uuid`
4. Windows `keybd_event` 注入

## 8. 目录基线

```text
cloud_keyboard/
  web/         # React 网页控制端
  server/      # Go 服务端
  pc-client/   # Go Windows 客户端
  spec.md
  protocol.md
  tasks.md
```

## 9. 风险与注意事项

1. 某些系统级快捷键可能被 Windows 自身拦截
2. `keybd_event` 可满足 MVP，但后续更稳妥方案可升级为 `SendInput`
3. 公网部署时必须补充鉴权与 TLS
4. 手机横屏全屏下需要持续验证不同浏览器兼容性

## 10. 验收标准

1. Go 服务端可编译并提供 `/ws`、`/api/status`、`/healthz`
2. Go PC 客户端启动后可注册成功并拿到配对码
3. 网页可看到在线 PC、配对码和会话状态
4. 网页配对后 PC 可收到 `pair_state=paired`
5. 网页发送 `key_event` 后可收到 `ack.success=true`
6. 网页或 PC 断开后，系统能清理会话并重新生成配对码
