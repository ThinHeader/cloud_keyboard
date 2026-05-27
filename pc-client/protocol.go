package main

import "encoding/json"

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
	ClientType string `json:"client_type"`
	DeviceID   string `json:"device_id"`
	DeviceName string `json:"device_name"`
	Platform   string `json:"platform"`
	AppVersion string `json:"app_version"`
}

type RegisterOkPayload struct {
	DeviceID               string `json:"device_id"`
	ClientType             string `json:"client_type"`
	HeartbeatIntervalMS    int64  `json:"heartbeat_interval_ms"`
	SessionResumeSupported bool   `json:"session_resume_supported"`
}

type PairCodeIssuedPayload struct {
	PairCode     string `json:"pair_code"`
	ExpiresInSec int64  `json:"expires_in_sec"`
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

type KeyEventPayload struct {
	EventType string   `json:"event_type"`
	KeyCode   string   `json:"key_code"`
	Modifiers []string `json:"modifiers"`
	Repeat    bool     `json:"repeat"`
}

type MouseEventPayload struct {
	EventType string  `json:"event_type"`
	Button    string  `json:"button,omitempty"`
	DX        float64 `json:"dx,omitempty"`
	DY        float64 `json:"dy,omitempty"`
	WheelX    float64 `json:"wheel_x,omitempty"`
	WheelY    float64 `json:"wheel_y,omitempty"`
}

type AckPayload struct {
	Success bool   `json:"success"`
	Message string `json:"message"`
}

type ErrorPayload struct {
	Code    int    `json:"code"`
	Message string `json:"message"`
}

func envelopeWithPayload(messageType, requestID, sessionID, sourceID, targetID string, payload any) Envelope {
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
