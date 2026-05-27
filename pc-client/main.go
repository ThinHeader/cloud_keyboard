package main

import "log"

func main() {
	config, err := loadOrCreateConfig()
	if err != nil {
		log.Fatal(err)
	}

	if err := runClient(config); err != nil {
		log.Fatal(err)
	}
}
