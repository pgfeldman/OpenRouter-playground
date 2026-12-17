.PHONY: help dev dev-node build electron package launch clean fresh_release

help:
	@echo "Available targets:"
	@echo "  make dev       		- Start Vite dev server for browser development"
	@echo "  make dev-node  		- Run the Node/tsx test script (src/index.ts)"
	@echo "  make build     		- Type-check with tsc and bundle with Vite"
	@echo "  make electron  		- Build and launch the Electron desktop app"
	@echo "  make package   		- Build and package standalone Electron binaries"
	@echo "  make launch    		- Run the packaged AppImage from release/"
	@echo "  make fresh_release     - Build and launch Electron with no .env file and no OpenRouter environment variables"
	@echo "  make clean     		- Remove build and packaging output directories"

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

fresh_release:
	@if [ -f .env.fresh_bak ]; then \
		echo "Error: .env.fresh_bak already exists. Restore or remove it first."; \
		exit 1; \
	fi; \
	had_env=0; \
	cleanup() { \
		if [ "$$had_env" -eq 1 ] && [ -f .env.fresh_bak ]; then \
			mv .env.fresh_bak .env; \
			echo "Restored .env"; \
		fi; \
	}; \
	trap cleanup EXIT; \
	trap 'cleanup; exit 130' INT; \
	trap 'cleanup; exit 143' TERM; \
	if [ -f .env ]; then \
		mv .env .env.fresh_bak; \
		had_env=1; \
		echo "Temporarily moved .env -> .env.fresh_bak"; \
	fi; \
	env -u OPENROUTER_API_KEY -u VITE_OPENROUTER_API_KEY npm run build && \
	env -u OPENROUTER_API_KEY -u VITE_OPENROUTER_API_KEY npx electron .

clean:
	rm -rf dist release