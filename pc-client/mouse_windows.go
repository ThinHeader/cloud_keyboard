package main

import (
	"fmt"
	"math"
	"slices"
	"sync"
	"syscall"
	"unsafe"
)

const (
	mouseEventMove       = 0x0001
	mouseEventLeftDown   = 0x0002
	mouseEventLeftUp     = 0x0004
	mouseEventRightDown  = 0x0008
	mouseEventRightUp    = 0x0010
	mouseEventMiddleDown = 0x0020
	mouseEventMiddleUp   = 0x0040
	mouseEventWheel      = 0x0800
	mouseEventHWheel     = 0x1000
	wheelDelta           = 120
)

var (
	heldMouseButtonsMu sync.Mutex
	heldMouseButtons   = map[string]struct{}{}
)

type mouseInput struct {
	Dx        int32
	Dy        int32
	MouseData uint32
	Flags     uint32
	Time      uint32
	ExtraInfo uintptr
}

type mouseInputEvent struct {
	Type  uint32
	_     uint32
	Mouse mouseInput
}

func applyMouseEvent(event MouseEventPayload) error {
	switch event.EventType {
	case "move":
		return moveMouse(event.DX, event.DY)
	case "click":
		return clickMouse(event.Button)
	case "button_down":
		return mouseButtonDown(event.Button)
	case "button_up":
		return mouseButtonUp(event.Button)
	case "wheel":
		return scrollMouse(event.WheelX, event.WheelY)
	default:
		return fmt.Errorf("unsupported mouse event_type: %s", event.EventType)
	}
}

func moveMouse(dx float64, dy float64) error {
	moveX := int32(math.Round(dx))
	moveY := int32(math.Round(dy))
	if moveX == 0 && moveY == 0 {
		return nil
	}
	return sendMouseInput(mouseInput{
		Dx:    moveX,
		Dy:    moveY,
		Flags: mouseEventMove,
	})
}

func clickMouse(button string) error {
	if err := mouseButtonDown(button); err != nil {
		return err
	}
	return mouseButtonUp(button)
}

func mouseButtonDown(button string) error {
	flags, err := mouseButtonFlags(button, true)
	if err != nil {
		return err
	}
	if err := sendMouseInput(mouseInput{Flags: flags}); err != nil {
		return err
	}
	rememberHeldMouseButton(normalizeMouseButton(button))
	return nil
}

func mouseButtonUp(button string) error {
	flags, err := mouseButtonFlags(button, false)
	if err != nil {
		return err
	}
	if err := sendMouseInput(mouseInput{Flags: flags}); err != nil {
		return err
	}
	forgetHeldMouseButton(normalizeMouseButton(button))
	return nil
}

func scrollMouse(wheelX float64, wheelY float64) error {
	if wheelY != 0 {
		if err := sendMouseInput(mouseInput{
			Flags:     mouseEventWheel,
			MouseData: uint32(int32(math.Round(wheelY * wheelDelta))),
		}); err != nil {
			return err
		}
	}
	if wheelX != 0 {
		if err := sendMouseInput(mouseInput{
			Flags:     mouseEventHWheel,
			MouseData: uint32(int32(math.Round(wheelX * wheelDelta))),
		}); err != nil {
			return err
		}
	}
	return nil
}

func mouseButtonFlags(button string, pressed bool) (uint32, error) {
	switch normalizeMouseButton(button) {
	case "left":
		if pressed {
			return mouseEventLeftDown, nil
		}
		return mouseEventLeftUp, nil
	case "right":
		if pressed {
			return mouseEventRightDown, nil
		}
		return mouseEventRightUp, nil
	case "middle":
		if pressed {
			return mouseEventMiddleDown, nil
		}
		return mouseEventMiddleUp, nil
	default:
		return 0, fmt.Errorf("unsupported mouse button: %s", button)
	}
}

func normalizeMouseButton(button string) string {
	if button == "" {
		return "left"
	}
	return button
}

func rememberHeldMouseButton(button string) {
	heldMouseButtonsMu.Lock()
	defer heldMouseButtonsMu.Unlock()
	heldMouseButtons[button] = struct{}{}
}

func forgetHeldMouseButton(button string) {
	heldMouseButtonsMu.Lock()
	defer heldMouseButtonsMu.Unlock()
	delete(heldMouseButtons, button)
}

func releaseHeldMouseButtons() error {
	heldMouseButtonsMu.Lock()
	buttons := make([]string, 0, len(heldMouseButtons))
	for button := range heldMouseButtons {
		buttons = append(buttons, button)
	}
	heldMouseButtons = map[string]struct{}{}
	heldMouseButtonsMu.Unlock()

	slices.Reverse(buttons)
	for _, button := range buttons {
		if err := mouseButtonUp(button); err != nil {
			return fmt.Errorf("release held mouse button %s failed: %w", button, err)
		}
	}
	return nil
}

func sendMouseInput(mouse mouseInput) error {
	event := mouseInputEvent{
		Type:  inputMouse,
		Mouse: mouse,
	}

	sent, _, callErr := procSendInput.Call(
		uintptr(1),
		uintptr(unsafe.Pointer(&event)),
		unsafe.Sizeof(event),
	)
	if callErr != syscall.Errno(0) {
		return callErr
	}
	if sent != 1 {
		return fmt.Errorf("SendInput sent %d mouse events", sent)
	}
	return nil
}
