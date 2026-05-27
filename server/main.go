package main

import (
	"crypto/rand"
	"encoding/json"
	"fmt"
	"log"
	"math/big"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

type ClientType string

const (
	ClientTypeWeb ClientType = "web"
	ClientTypePC  ClientType = "pc"

	ErrNotRegistered          = 1001
	ErrInvalidPairCode        = 1002
	ErrPairCodeExpired        = 1003
	ErrTargetOffline          = 1004
	ErrUnauthorized           = 1005
	ErrInvalidMessage         = 1006
	ErrDeviceBusy             = 1007
	heartbeatIntervalMS       = 15000
	pairCodeExpireMS    int64 = 300000
)

type Envelope struct {
	Type      string          `json:"type"`
	RequestID string          `json:"request_id,omitempty"`
	SessionID string          `json:"session_id,omitempty"`
	SourceID  string          `json:"source_id,omitempty"`
	TargetID  string          `json:"target_id,omitempty"`
	Timestamp int64           `json:"timestamp,omitempty"`
	Payload   json.RawMessage `json:"payload"`
}

type RegisterPayload struct {
	ClientType ClientType `json:"client_type"`
	DeviceID   string     `json:"device_id"`
	DeviceName string     `json:"device_name"`
	Platform   string     `json:"platform"`
	AppVersion string     `json:"app_version"`
}

type RegisterOkPayload struct {
	DeviceID               string     `json:"device_id"`
	ClientType             ClientType `json:"client_type"`
	HeartbeatIntervalMS    int64      `json:"heartbeat_interval_ms"`
	SessionResumeSupported bool       `json:"session_resume_supported"`
}

type PairCodeIssuedPayload struct {
	PairCode     string `json:"pair_code"`
	ExpiresInSec int64  `json:"expires_in_sec"`
}

type PairRequestPayload struct {
	PairCode string `json:"pair_code"`
}

type PairResultPayload struct {
	Success    bool   `json:"success"`
	SessionID  string `json:"session_id"`
	TargetID   string `json:"target_id"`
	TargetName string `json:"target_name"`
}

type PairStatePayload struct {
	State   string `json:"state"`
	WebID   string `json:"web_id,omitempty"`
	WebName string `json:"web_name,omitempty"`
}

type SessionClosedPayload struct {
	Reason   string `json:"reason"`
	PeerID   string `json:"peer_id,omitempty"`
	PeerName string `json:"peer_name,omitempty"`
}

type MouseEventPayload struct {
	EventType string  `json:"event_type"`
	Button    string  `json:"button,omitempty"`
	DX        float64 `json:"dx,omitempty"`
	DY        float64 `json:"dy,omitempty"`
	WheelX    float64 `json:"wheel_x,omitempty"`
	WheelY    float64 `json:"wheel_y,omitempty"`
}

type ErrorPayload struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

type DeviceStatusPayload struct {
	DeviceID             string     `json:"device_id"`
	DeviceName           string     `json:"device_name"`
	ClientType           ClientType `json:"client_type"`
	PairCode             *string    `json:"pair_code,omitempty"`
	PairCodeExpiresInSec *int64     `json:"pair_code_expires_in_sec,omitempty"`
	SessionID            *string    `json:"session_id,omitempty"`
	PeerID               *string    `json:"peer_id,omitempty"`
	PeerName             *string    `json:"peer_name,omitempty"`
}

type SessionStatusPayload struct {
	SessionID     string  `json:"session_id"`
	WebDeviceID   string  `json:"web_device_id"`
	WebDeviceName *string `json:"web_device_name,omitempty"`
	PCDeviceID    string  `json:"pc_device_id"`
	PCDeviceName  *string `json:"pc_device_name,omitempty"`
}

type ServerStatusPayload struct {
	ServerTimeMS     int64                  `json:"server_time_ms"`
	OnlineWebClients int                    `json:"online_web_clients"`
	OnlinePCClients  int                    `json:"online_pc_clients"`
	ActiveSessions   int                    `json:"active_sessions"`
	Devices          []DeviceStatusPayload  `json:"devices"`
	Sessions         []SessionStatusPayload `json:"sessions"`
}

type ClientConnection struct {
	DeviceID   string
	DeviceName string
	ClientType ClientType
	Conn       *websocket.Conn
	Send       chan Envelope
}

type PairCodeEntry struct {
	PCDeviceID  string
	ExpiresAtMS int64
}

type SessionEntry struct {
	SessionID   string
	WebDeviceID string
	PCDeviceID  string
}

type AppState struct {
	mu        sync.RWMutex
	clients   map[string]*ClientConnection
	pairCodes map[string]*PairCodeEntry
	sessions  map[string]*SessionEntry
}

func newAppState() *AppState {
	return &AppState{
		clients:   make(map[string]*ClientConnection),
		pairCodes: make(map[string]*PairCodeEntry),
		sessions:  make(map[string]*SessionEntry),
	}
}

func main() {
	state := newAppState()
	mux := http.NewServeMux()
	mux.HandleFunc("/ws", state.handleWebSocket)
	mux.HandleFunc("/api/status", state.handleStatus)
	mux.HandleFunc("/healthz", func(w http.ResponseWriter, _ *http.Request) {
		_, _ = w.Write([]byte("ok"))
	})
	mux.HandleFunc("/", staticHandler())

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	addr := ":" + port
	log.Printf("cloud keyboard server listening on %s", addr)
	if err := http.ListenAndServe(addr, mux); err != nil {
		log.Fatal(err)
	}
}

func staticHandler() http.HandlerFunc {
	distDir := filepath.Clean(filepath.Join("..", "web", "dist"))
	fallbackDir := filepath.Clean(filepath.Join("..", "web"))
	rootDir := distDir
	if _, err := os.Stat(distDir); err != nil {
		rootDir = fallbackDir
	}

	fileServer := http.FileServer(http.Dir(rootDir))
	return func(w http.ResponseWriter, r *http.Request) {
		requested := filepath.Clean(filepath.Join(rootDir, filepath.Clean(r.URL.Path)))
		if info, err := os.Stat(requested); err == nil && !info.IsDir() {
			fileServer.ServeHTTP(w, r)
			return
		}

		indexPath := filepath.Join(rootDir, "index.html")
		if _, err := os.Stat(indexPath); err == nil {
			http.ServeFile(w, r, indexPath)
			return
		}

		http.NotFound(w, r)
	}
}

var upgrader = websocket.Upgrader{
	CheckOrigin: func(_ *http.Request) bool { return true },
}

func (s *AppState) handleWebSocket(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("upgrade websocket failed: %v", err)
		return
	}

	client := &ClientConnection{
		Conn: conn,
		Send: make(chan Envelope, 32),
	}

	go client.writeLoop()
	client.readLoop(s)
}

func (c *ClientConnection) writeLoop() {
	defer c.Conn.Close()
	for envelope := range c.Send {
		if err := c.Conn.WriteJSON(envelope); err != nil {
			return
		}
	}
}

func (c *ClientConnection) readLoop(state *AppState) {
	defer func() {
		state.cleanupDisconnectedClient(c)
		close(c.Send)
		_ = c.Conn.Close()
	}()

	for {
		var envelope Envelope
		if err := c.Conn.ReadJSON(&envelope); err != nil {
			if !websocket.IsCloseError(err, websocket.CloseNormalClosure, websocket.CloseGoingAway) {
				log.Printf("read websocket failed: %v", err)
			}
			return
		}
		state.processMessage(c, &envelope)
	}
}

func (s *AppState) processMessage(conn *ClientConnection, envelope *Envelope) {
	switch envelope.Type {
	case "register":
		s.handleRegister(conn, envelope)
	case "pair_request":
		s.handlePairRequest(conn, envelope)
	case "key_event":
		s.handleKeyEvent(conn, envelope)
	case "mouse_event":
		s.handleMouseEvent(conn, envelope)
	case "ack":
		s.handleAck(conn, envelope)
	case "ping":
		s.sendToConnection(conn, newEnvelope("pong", envelope.RequestID, envelope.SessionID, "server", envelope.SourceID, map[string]any{}))
	default:
		s.sendError(conn, envelope.RequestID, ErrInvalidMessage, "unknown message type")
	}
}

func (s *AppState) handleRegister(conn *ClientConnection, envelope *Envelope) {
	var payload RegisterPayload
	if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
		s.sendError(conn, envelope.RequestID, ErrInvalidMessage, "invalid register payload")
		return
	}
	if payload.DeviceID == "" || payload.DeviceName == "" {
		s.sendError(conn, envelope.RequestID, ErrInvalidMessage, "device_id and device_name are required")
		return
	}
	if payload.ClientType != ClientTypeWeb && payload.ClientType != ClientTypePC {
		s.sendError(conn, envelope.RequestID, ErrInvalidMessage, "invalid client_type")
		return
	}

	conn.DeviceID = payload.DeviceID
	conn.DeviceName = payload.DeviceName
	conn.ClientType = payload.ClientType

	s.mu.Lock()
	if existing, ok := s.clients[payload.DeviceID]; ok && existing != conn {
		_ = existing.Conn.Close()
	}
	s.clients[payload.DeviceID] = conn
	s.mu.Unlock()

	s.sendToConnection(conn, newEnvelope(
		"register_ok",
		envelope.RequestID,
		"",
		"server",
		payload.DeviceID,
		RegisterOkPayload{
			DeviceID:               payload.DeviceID,
			ClientType:             payload.ClientType,
			HeartbeatIntervalMS:    heartbeatIntervalMS,
			SessionResumeSupported: false,
		},
	))

	if payload.ClientType == ClientTypePC {
		s.issuePairCodeToPC(payload.DeviceID)
	}
}

func (s *AppState) handlePairRequest(conn *ClientConnection, envelope *Envelope) {
	if conn.DeviceID == "" || conn.ClientType != ClientTypeWeb {
		s.sendError(conn, envelope.RequestID, ErrNotRegistered, "web client not registered")
		return
	}

	var payload PairRequestPayload
	if err := json.Unmarshal(envelope.Payload, &payload); err != nil || payload.PairCode == "" {
		s.sendError(conn, envelope.RequestID, ErrInvalidMessage, "invalid pair request")
		return
	}

	s.mu.Lock()
	entry, ok := s.pairCodes[payload.PairCode]
	if !ok {
		s.mu.Unlock()
		s.sendError(conn, envelope.RequestID, ErrInvalidPairCode, "invalid pair code")
		return
	}

	if entry.ExpiresAtMS < nowMS() {
		expiredPC := entry.PCDeviceID
		delete(s.pairCodes, payload.PairCode)
		s.mu.Unlock()
		s.issuePairCodeToPC(expiredPC)
		s.sendError(conn, envelope.RequestID, ErrPairCodeExpired, "pair code expired")
		return
	}

	pcConn, ok := s.clients[entry.PCDeviceID]
	if !ok {
		s.mu.Unlock()
		s.sendError(conn, envelope.RequestID, ErrTargetOffline, "target offline")
		return
	}

	if s.findSessionByDeviceLocked(conn.DeviceID) != nil {
		s.mu.Unlock()
		s.sendError(conn, envelope.RequestID, ErrDeviceBusy, "web client already paired")
		return
	}
	if s.findSessionByDeviceLocked(entry.PCDeviceID) != nil {
		s.mu.Unlock()
		s.sendError(conn, envelope.RequestID, ErrDeviceBusy, "target already paired")
		return
	}

	sessionID := generateSessionID()
	session := &SessionEntry{SessionID: sessionID, WebDeviceID: conn.DeviceID, PCDeviceID: entry.PCDeviceID}
	s.sessions[sessionID] = session
	delete(s.pairCodes, payload.PairCode)
	s.mu.Unlock()

	s.sendToConnection(conn, newEnvelope(
		"pair_result",
		envelope.RequestID,
		sessionID,
		"server",
		conn.DeviceID,
		PairResultPayload{Success: true, SessionID: sessionID, TargetID: pcConn.DeviceID, TargetName: pcConn.DeviceName},
	))

	s.sendToDevice(pcConn.DeviceID, newEnvelope(
		"pair_state",
		envelope.RequestID,
		sessionID,
		"server",
		pcConn.DeviceID,
		PairStatePayload{State: "paired", WebID: conn.DeviceID, WebName: conn.DeviceName},
	))
}

func (s *AppState) handleKeyEvent(conn *ClientConnection, envelope *Envelope) {
	s.forwardSessionEvent(conn, envelope)
}

func (s *AppState) handleMouseEvent(conn *ClientConnection, envelope *Envelope) {
	s.forwardSessionEvent(conn, envelope)
}

func (s *AppState) forwardSessionEvent(conn *ClientConnection, envelope *Envelope) {
	if conn.DeviceID == "" || conn.ClientType != ClientTypeWeb {
		s.sendError(conn, envelope.RequestID, ErrNotRegistered, "web client not registered")
		return
	}
	if envelope.SessionID == "" {
		s.sendError(conn, envelope.RequestID, ErrUnauthorized, "missing session id")
		return
	}

	s.mu.RLock()
	session, ok := s.sessions[envelope.SessionID]
	s.mu.RUnlock()
	if !ok || session.WebDeviceID != conn.DeviceID {
		s.sendError(conn, envelope.RequestID, ErrUnauthorized, "unauthorized session")
		return
	}

	envelope.SourceID = conn.DeviceID
	envelope.TargetID = session.PCDeviceID
	s.sendToDevice(session.PCDeviceID, *envelope)
}

func (s *AppState) handleAck(conn *ClientConnection, envelope *Envelope) {
	if conn.DeviceID == "" || conn.ClientType != ClientTypePC {
		s.sendError(conn, envelope.RequestID, ErrNotRegistered, "pc client not registered")
		return
	}
	if envelope.SessionID == "" {
		s.sendError(conn, envelope.RequestID, ErrUnauthorized, "missing session id")
		return
	}

	s.mu.RLock()
	session, ok := s.sessions[envelope.SessionID]
	s.mu.RUnlock()
	if !ok || session.PCDeviceID != conn.DeviceID {
		s.sendError(conn, envelope.RequestID, ErrUnauthorized, "unauthorized session")
		return
	}

	envelope.SourceID = conn.DeviceID
	envelope.TargetID = session.WebDeviceID
	s.sendToDevice(session.WebDeviceID, *envelope)
}

func (s *AppState) handleStatus(w http.ResponseWriter, _ *http.Request) {
	payload := s.snapshotStatus()
	w.Header().Set("Content-Type", "application/json")
	_ = json.NewEncoder(w).Encode(payload)
}

func (s *AppState) snapshotStatus() ServerStatusPayload {
	s.mu.RLock()
	defer s.mu.RUnlock()

	sessions := make([]SessionStatusPayload, 0, len(s.sessions))
	for _, session := range s.sessions {
		var webName *string
		var pcName *string
		if client, ok := s.clients[session.WebDeviceID]; ok {
			value := client.DeviceName
			webName = &value
		}
		if client, ok := s.clients[session.PCDeviceID]; ok {
			value := client.DeviceName
			pcName = &value
		}
		sessions = append(sessions, SessionStatusPayload{
			SessionID:     session.SessionID,
			WebDeviceID:   session.WebDeviceID,
			WebDeviceName: webName,
			PCDeviceID:    session.PCDeviceID,
			PCDeviceName:  pcName,
		})
	}
	sort.Slice(sessions, func(i, j int) bool {
		return sessions[i].SessionID < sessions[j].SessionID
	})

	devices := make([]DeviceStatusPayload, 0, len(s.clients))
	onlineWeb := 0
	onlinePC := 0
	for _, client := range s.clients {
		if client.ClientType == ClientTypeWeb {
			onlineWeb++
		} else if client.ClientType == ClientTypePC {
			onlinePC++
		}

		var pairCode *string
		var expires *int64
		for code, entry := range s.pairCodes {
			if entry.PCDeviceID == client.DeviceID {
				c := code
				pairCode = &c
				remain := maxInt64(0, (entry.ExpiresAtMS-nowMS()+999)/1000)
				expires = &remain
				break
			}
		}

		var sessionID *string
		var peerID *string
		var peerName *string
		if session := s.findSessionByDeviceLocked(client.DeviceID); session != nil {
			value := session.SessionID
			sessionID = &value
			otherDeviceID := session.WebDeviceID
			if client.DeviceID == session.WebDeviceID {
				otherDeviceID = session.PCDeviceID
			}
			peerID = &otherDeviceID
			if peer, ok := s.clients[otherDeviceID]; ok {
				value := peer.DeviceName
				peerName = &value
			}
		}

		devices = append(devices, DeviceStatusPayload{
			DeviceID:             client.DeviceID,
			DeviceName:           client.DeviceName,
			ClientType:           client.ClientType,
			PairCode:             pairCode,
			PairCodeExpiresInSec: expires,
			SessionID:            sessionID,
			PeerID:               peerID,
			PeerName:             peerName,
		})
	}
	sort.Slice(devices, func(i, j int) bool {
		return strings.ToLower(devices[i].DeviceName) < strings.ToLower(devices[j].DeviceName)
	})

	return ServerStatusPayload{
		ServerTimeMS:     nowMS(),
		OnlineWebClients: onlineWeb,
		OnlinePCClients:  onlinePC,
		ActiveSessions:   len(s.sessions),
		Devices:          devices,
		Sessions:         sessions,
	}
}

func (s *AppState) issuePairCodeToPC(pcDeviceID string) {
	s.mu.Lock()
	defer s.mu.Unlock()

	client, ok := s.clients[pcDeviceID]
	if !ok || client.ClientType != ClientTypePC {
		return
	}

	for code, entry := range s.pairCodes {
		if entry.PCDeviceID == pcDeviceID {
			delete(s.pairCodes, code)
		}
	}

	pairCode := generatePairCode()
	s.pairCodes[pairCode] = &PairCodeEntry{
		PCDeviceID:  pcDeviceID,
		ExpiresAtMS: nowMS() + pairCodeExpireMS,
	}

	s.sendToConnectionLocked(client, newEnvelope(
		"pair_code_issued",
		"",
		"",
		"server",
		pcDeviceID,
		PairCodeIssuedPayload{PairCode: pairCode, ExpiresInSec: pairCodeExpireMS / 1000},
	))
}

func (s *AppState) cleanupDisconnectedClient(disconnected *ClientConnection) {
	if disconnected.DeviceID == "" {
		return
	}

	s.mu.Lock()
	current, ok := s.clients[disconnected.DeviceID]
	if !ok || current != disconnected {
		s.mu.Unlock()
		return
	}
	delete(s.clients, disconnected.DeviceID)

	related := make([]*SessionEntry, 0)
	for sessionID, session := range s.sessions {
		if session.WebDeviceID == disconnected.DeviceID || session.PCDeviceID == disconnected.DeviceID {
			related = append(related, session)
			delete(s.sessions, sessionID)
		}
	}

	for code, entry := range s.pairCodes {
		if entry.PCDeviceID == disconnected.DeviceID {
			delete(s.pairCodes, code)
		}
	}

	notify := make([]func(), 0, len(related)+1)
	for _, session := range related {
		session := session
		if disconnected.ClientType == ClientTypePC {
			notify = append(notify, func() {
				s.sendToDevice(session.WebDeviceID, newEnvelope(
					"session_closed",
					"",
					session.SessionID,
					"server",
					session.WebDeviceID,
					SessionClosedPayload{Reason: "target_offline", PeerID: disconnected.DeviceID, PeerName: disconnected.DeviceName},
				))
			})
		} else {
			notify = append(notify, func() {
				s.sendToDevice(session.PCDeviceID, newEnvelope(
					"pair_state",
					"",
					session.SessionID,
					"server",
					session.PCDeviceID,
					PairStatePayload{State: "unpaired"},
				))
				s.issuePairCodeToPC(session.PCDeviceID)
			})
		}
	}
	s.mu.Unlock()

	for _, fn := range notify {
		fn()
	}

	log.Printf("client disconnected: %s", disconnected.DeviceID)
}

func (s *AppState) findSessionByDeviceLocked(deviceID string) *SessionEntry {
	for _, session := range s.sessions {
		if session.WebDeviceID == deviceID || session.PCDeviceID == deviceID {
			return session
		}
	}
	return nil
}

func (s *AppState) sendError(conn *ClientConnection, requestID string, code int, message string) {
	s.sendToConnection(conn, newEnvelope("error", requestID, "", "server", conn.DeviceID, ErrorPayload{Code: code, Message: message}))
}

func (s *AppState) sendToDevice(deviceID string, envelope Envelope) {
	s.mu.RLock()
	client := s.clients[deviceID]
	s.mu.RUnlock()
	if client != nil {
		s.sendToConnection(client, envelope)
	}
}

func (s *AppState) sendToConnection(conn *ClientConnection, envelope Envelope) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	s.sendToConnectionLocked(conn, envelope)
}

func (s *AppState) sendToConnectionLocked(conn *ClientConnection, envelope Envelope) {
	select {
	case conn.Send <- envelope:
	default:
		go func() { _ = conn.Conn.Close() }()
	}
}

func newEnvelope(messageType, requestID, sessionID, sourceID, targetID string, payload any) Envelope {
	raw, _ := json.Marshal(payload)
	return Envelope{
		Type:      messageType,
		RequestID: requestID,
		SessionID: sessionID,
		SourceID:  sourceID,
		TargetID:  targetID,
		Timestamp: nowMS(),
		Payload:   raw,
	}
}

func nowMS() int64 {
	return time.Now().UnixMilli()
}

func generateSessionID() string {
	return fmt.Sprintf("session-%d", time.Now().UnixNano())
}

func generatePairCode() string {
	var builder strings.Builder
	for range 6 {
		value, err := rand.Int(rand.Reader, big.NewInt(10))
		if err != nil {
			builder.WriteByte('0')
			continue
		}
		builder.WriteByte(byte('0' + value.Int64()))
	}
	return builder.String()
}

func maxInt64(a, b int64) int64 {
	if a > b {
		return a
	}
	return b
}
