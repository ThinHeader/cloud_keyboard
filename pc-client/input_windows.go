package main

import (
	"fmt"
	"slices"
	"sync"
	"syscall"
	"unsafe"
)

const (
	inputMouse       = 0
	inputKeyboard    = 1
	mapVKToVSCEx     = 4
	keyEventExtended = 0x0001
	keyEventKeyUp    = 0x0002
	keyEventScanCode = 0x0008
)

var (
	user32            = syscall.NewLazyDLL("user32.dll")
	procSendInput     = user32.NewProc("SendInput")
	procMapVirtualKey = user32.NewProc("MapVirtualKeyW")
	heldKeysMu        sync.Mutex
	heldKeys          = map[string]struct{}{}
)

type keyboardInput struct {
	Vk        uint16
	Scan      uint16
	Flags     uint32
	Time      uint32
	ExtraInfo uintptr
}

type input struct {
	Type     uint32
	_        uint32
	Keyboard keyboardInput
	_        [8]byte
}

func applyKeyEvent(event KeyEventPayload) error {
	switch event.EventType {
	case "key_tap":
		return tapKeyWithModifiers(event.KeyCode, event.Modifiers)
	case "key_down":
		if err := keyDown(event.KeyCode); err != nil {
			return err
		}
		rememberHeldKey(event.KeyCode)
		return nil
	case "key_up":
		if err := keyUp(event.KeyCode); err != nil {
			return err
		}
		forgetHeldKey(event.KeyCode)
		return nil
	default:
		return fmt.Errorf("unsupported event_type: %s", event.EventType)
	}
}

func tapKeyWithModifiers(keyCode string, modifiers []string) (err error) {
	pressedModifiers := make([]string, 0, len(modifiers))
	keyPressed := false

	defer func() {
		if keyPressed {
			if releaseErr := keyUp(keyCode); err == nil && releaseErr != nil {
				err = releaseErr
			}
		}
		for index := len(pressedModifiers) - 1; index >= 0; index-- {
			if releaseErr := keyUp(pressedModifiers[index]); err == nil && releaseErr != nil {
				err = releaseErr
			}
		}
	}()

	for _, modifier := range modifiers {
		if err = keyDown(modifier); err != nil {
			return err
		}
		pressedModifiers = append(pressedModifiers, modifier)
	}
	if err = keyDown(keyCode); err != nil {
		return err
	}
	keyPressed = true
	if err = keyUp(keyCode); err != nil {
		return err
	}
	keyPressed = false
	return nil
}

func keyDown(keyCode string) error {
	return sendKey(keyCode, false)
}

func keyUp(keyCode string) error {
	return sendKey(keyCode, true)
}

func rememberHeldKey(keyCode string) {
	heldKeysMu.Lock()
	defer heldKeysMu.Unlock()
	heldKeys[keyCode] = struct{}{}
}

func forgetHeldKey(keyCode string) {
	heldKeysMu.Lock()
	defer heldKeysMu.Unlock()
	delete(heldKeys, keyCode)
}

func releaseHeldKeys() error {
	heldKeysMu.Lock()
	keys := make([]string, 0, len(heldKeys))
	for keyCode := range heldKeys {
		keys = append(keys, keyCode)
	}
	heldKeys = map[string]struct{}{}
	heldKeysMu.Unlock()

	slices.Reverse(keys)
	for _, keyCode := range keys {
		if err := keyUp(keyCode); err != nil {
			return fmt.Errorf("release held key %s failed: %w", keyCode, err)
		}
	}
	return nil
}

func sendKey(keyCode string, keyUp bool) error {
	vk, ok := keyCodeToVK(keyCode)
	if !ok {
		return fmt.Errorf("unsupported key_code: %s", keyCode)
	}

	event := input{
		Type:     inputKeyboard,
		Keyboard: resolveKeyboardInput(keyCode, vk, keyUp),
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
		return fmt.Errorf("SendInput sent %d events", sent)
	}
	return nil
}

func resolveKeyboardInput(keyCode string, vk uint16, keyUp bool) keyboardInput {
	if shouldPreferVirtualKey(keyCode) {
		return keyboardInputForVK(keyCode, vk, keyUp)
	}

	mapped, _, _ := procMapVirtualKey.Call(uintptr(vk), uintptr(mapVKToVSCEx))
	if mapped == 0 {
		return keyboardInputForVK(keyCode, vk, keyUp)
	}

	flags := uint32(keyEventScanCode)
	if keyUp {
		flags |= keyEventKeyUp
	}
	if isExtendedKey(keyCode) || (mapped&0xFF00) != 0 {
		flags |= keyEventExtended
	}

	return keyboardInput{
		Scan:  uint16(mapped & 0xFF),
		Flags: flags,
	}
}

func keyboardInputForVK(keyCode string, vk uint16, keyUp bool) keyboardInput {
	flags := uint32(0)
	if isExtendedKey(keyCode) {
		flags |= keyEventExtended
	}
	if keyUp {
		flags |= keyEventKeyUp
	}

	return keyboardInput{
		Vk:    vk,
		Flags: flags,
	}
}

func shouldPreferVirtualKey(keyCode string) bool {
	switch keyCode {
	case "Pause", "PrintScreen":
		return true
	default:
		return false
	}
}

func isExtendedKey(keyCode string) bool {
	switch keyCode {
	case "AltRight", "ControlRight", "Insert", "Delete", "Home", "End", "PageUp", "PageDown", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "MetaLeft", "MetaRight", "ContextMenu":
		return true
	default:
		return false
	}
}
