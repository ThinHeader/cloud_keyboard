package main

import (
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

type socketClient struct {
	conn    *websocket.Conn
	writeMu sync.Mutex
}

func runClient(config ClientConfig) error {
	attempt := 0
	for {
		err := connectOnce(config)
		if err != nil {
			log.Printf("connection lost: %v", err)
		}
		waitSeconds := reconnectDelaySeconds(attempt)
		attempt++
		log.Printf("retrying in %d seconds", waitSeconds)
		time.Sleep(time.Duration(waitSeconds) * time.Second)
	}
}

func connectOnce(config ClientConfig) error {
	conn, _, err := websocket.DefaultDialer.Dial(config.ServerURL, nil)
	if err != nil {
		return fmt.Errorf("dial server failed: %w", err)
	}
	defer conn.Close()
	defer func() {
		if releaseErr := releaseHeldKeys(); releaseErr != nil {
			log.Printf("release held keys failed: %v", releaseErr)
		}
		if releaseErr := releaseHeldMouseButtons(); releaseErr != nil {
			log.Printf("release held mouse buttons failed: %v", releaseErr)
		}
	}()

	client := &socketClient{conn: conn}
	heartbeatUpdates := make(chan time.Duration, 1)
	done := make(chan error, 1)

	if err := client.sendEnvelope(envelopeWithPayload(
		"register",
		fmt.Sprintf("register-%d", nowMS()),
		"",
		"",
		"",
		RegisterPayload{
			ClientType: "pc",
			DeviceID:   config.DeviceID,
			DeviceName: config.DeviceName,
			Platform:   "windows",
			AppVersion: "0.1.0",
		},
	)); err != nil {
		return err
	}
	log.Printf("connected to server: %s", config.ServerURL)

	go func() {
		done <- client.readLoop(config, heartbeatUpdates)
	}()

	heartbeat := 15 * time.Second
	ticker := time.NewTicker(heartbeat)
	defer ticker.Stop()

	for {
		select {
		case err := <-done:
			return err
		case duration := <-heartbeatUpdates:
			ticker.Stop()
			ticker = time.NewTicker(duration)
			log.Printf("heartbeat interval updated to %s", duration)
		case <-ticker.C:
			if err := client.sendEnvelope(envelopeWithPayload(
				"ping",
				fmt.Sprintf("ping-%d", nowMS()),
				"",
				config.DeviceID,
				"server",
				map[string]any{},
			)); err != nil {
				return fmt.Errorf("send heartbeat failed: %w", err)
			}
		}
	}
}

func (c *socketClient) readLoop(config ClientConfig, heartbeatUpdates chan<- time.Duration) error {
	for {
		var envelope Envelope
		if err := c.conn.ReadJSON(&envelope); err != nil {
			return err
		}

		switch envelope.Type {
		case "register_ok":
			var payload RegisterOkPayload
			if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
				return fmt.Errorf("decode register_ok failed: %w", err)
			}
			interval := time.Duration(payload.HeartbeatIntervalMS) * time.Millisecond
			select {
			case heartbeatUpdates <- interval:
			default:
			}
			log.Printf("registered: %s (%s)", payload.DeviceID, payload.ClientType)
		case "pair_code_issued":
			var payload PairCodeIssuedPayload
			if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
				return fmt.Errorf("decode pair_code_issued failed: %w", err)
			}
			log.Printf("new pair code: %s, expires in %d seconds", payload.PairCode, payload.ExpiresInSec)
		case "pair_state":
			var payload PairStatePayload
			if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
				return fmt.Errorf("decode pair_state failed: %w", err)
			}
			if payload.State == "paired" {
				log.Printf("paired with web controller: %s", firstNonEmpty(payload.WebName, payload.WebID))
			} else {
				if err := releaseHeldKeys(); err != nil {
					log.Printf("release held keys failed: %v", err)
				}
				if err := releaseHeldMouseButtons(); err != nil {
					log.Printf("release held mouse buttons failed: %v", err)
				}
				log.Printf("controller disconnected, waiting for next pair")
			}
		case "session_closed":
			var payload SessionClosedPayload
			if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
				return fmt.Errorf("decode session_closed failed: %w", err)
			}
			if err := releaseHeldKeys(); err != nil {
				log.Printf("release held keys failed: %v", err)
			}
			if err := releaseHeldMouseButtons(); err != nil {
				log.Printf("release held mouse buttons failed: %v", err)
			}
			log.Printf("session closed: %s %s", payload.Reason, firstNonEmpty(payload.PeerName, payload.PeerID))
		case "key_event":
			ack := handleKeyEvent(config, envelope)
			if err := c.sendEnvelope(ack); err != nil {
				return fmt.Errorf("send ack failed: %w", err)
			}
		case "mouse_event":
			ack := handleMouseEvent(config, envelope)
			if err := c.sendEnvelope(ack); err != nil {
				return fmt.Errorf("send ack failed: %w", err)
			}
		case "pong":
			log.Printf("received pong")
		case "error":
			var payload ErrorPayload
			if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
				return fmt.Errorf("decode error failed: %w", err)
			}
			log.Printf("server error: %d %s", payload.Code, payload.Message)
		default:
			log.Printf("ignored message type: %s", envelope.Type)
		}
	}
}

func handleKeyEvent(config ClientConfig, envelope Envelope) Envelope {
	var payload KeyEventPayload
	if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
		return envelopeWithPayload(
			"ack",
			envelope.RequestID,
			envelope.SessionID,
			config.DeviceID,
			envelope.SourceID,
			AckPayload{Success: false, Message: fmt.Sprintf("invalid key_event payload: %v", err)},
		)
	}

	err := applyKeyEvent(payload)
	success := err == nil
	message := "ok"
	if err != nil {
		message = err.Error()
	}

	return envelopeWithPayload(
		"ack",
		envelope.RequestID,
		envelope.SessionID,
		config.DeviceID,
		envelope.SourceID,
		AckPayload{Success: success, Message: message},
	)
}

func handleMouseEvent(config ClientConfig, envelope Envelope) Envelope {
	var payload MouseEventPayload
	if err := json.Unmarshal(envelope.Payload, &payload); err != nil {
		return envelopeWithPayload(
			"ack",
			envelope.RequestID,
			envelope.SessionID,
			config.DeviceID,
			envelope.SourceID,
			AckPayload{Success: false, Message: fmt.Sprintf("invalid mouse_event payload: %v", err)},
		)
	}

	err := applyMouseEvent(payload)
	success := err == nil
	message := "ok"
	if err != nil {
		message = err.Error()
	}

	return envelopeWithPayload(
		"ack",
		envelope.RequestID,
		envelope.SessionID,
		config.DeviceID,
		envelope.SourceID,
		AckPayload{Success: success, Message: message},
	)
}

func (c *socketClient) sendEnvelope(envelope Envelope) error {
	c.writeMu.Lock()
	defer c.writeMu.Unlock()
	return c.conn.WriteJSON(envelope)
}

func reconnectDelaySeconds(attempt int) int {
	switch attempt {
	case 0, 1:
		return 2
	case 2:
		return 3
	case 3:
		return 5
	case 4:
		return 8
	default:
		return 10
	}
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return "unknown"
}
