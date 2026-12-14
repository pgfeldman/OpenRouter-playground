.PHONY: help dev dev-node build electron package launch clean

help:
	@echo "Available targets:"
	@echo "  make dev       - Start Vite dev server for browser development"
	@echo "  make dev-node  - Run the Node/tsx test script (src/index.ts)"
	@echo "  make build     - Type-check with tsc and bundle with Vite"
	@echo "  make electron  - Build and launch the Electron desktop app"
	@echo "  make package   - Build and package standalone Electron binaries"
	@echo "  make launch    - Run the packaged AppImage from release/"
	@echo "  make clean     - Remove build and packaging output directories"

dev:
	npm run dev

dev-node:
	npm run dev:node

build:
	npm run build

electron: build
	npx electron .

package: build
	npx electron-builder

launch:
	@APPIMAGE=$$(ls release/*.AppImage 2>/dev/null | head -n 1); \
	if [ -z "$$APPIMAGE" ]; then \
		echo "No AppImage found in release/. Run 'make package' first."; \
		exit 1; \
	fi; \
	chmod +x "$$APPIMAGE" && "$$APPIMAGE" --appimage-extract-and-run

clean:
	rm -rf dist release