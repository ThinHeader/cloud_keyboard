package main

import (
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"time"

	"github.com/google/uuid"
)

type ClientConfig struct {
	ServerURL  string `json:"server_url"`
	DeviceID   string `json:"device_id"`
	DeviceName string `json:"device_name"`
}

func loadOrCreateConfig() (ClientConfig, error) {
	paths, err := configPaths()
	if err != nil {
		return ClientConfig{}, err
	}

	for _, path := range paths {
		if content, err := os.ReadFile(path); err == nil {
			var config ClientConfig
			if err := json.Unmarshal(content, &config); err == nil {
				return config, nil
			}
		}
	}

	config := ClientConfig{
		ServerURL:  "ws://127.0.0.1:8080/ws",
		DeviceID:   fmt.Sprintf("pc-%s", uuid.NewString()),
		DeviceName: hostname(),
	}

	content, err := json.MarshalIndent(config, "", "  ")
	if err != nil {
		return ClientConfig{}, err
	}

	for _, path := range paths {
		if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
			continue
		}
		if err := os.WriteFile(path, content, 0o644); err == nil {
			return config, nil
		}
	}

	return ClientConfig{}, fmt.Errorf("failed to write config to any supported path")
}

func configPaths() ([]string, error) {
	paths := make([]string, 0, 3)

	if explicit := os.Getenv("CLOUD_KEYBOARD_CONFIG_PATH"); explicit != "" {
		paths = append(paths, explicit)
	}

	if base, err := os.UserConfigDir(); err == nil {
		paths = append(paths, filepath.Join(base, "cloud_keyboard", "pc-client.json"))
	}

	workingDir, err := os.Getwd()
	if err != nil {
		return nil, err
	}
	paths = append(paths, filepath.Join(workingDir, "pc-client.local.json"))

	return paths, nil
}

func hostname() string {
	if value := os.Getenv("COMPUTERNAME"); value != "" {
		return value
	}
	return "Windows-PC"
}

func nowMS() int64 {
	return time.Now().UnixMilli()
}
