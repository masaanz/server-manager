#!/usr/bin/env bash
# ==============================================================================
# VortexOps — 1-Line Self-Hosted VPS Installer
# ==============================================================================
set -e

CYAN='\033[0;36m'
GREEN='\033[0;32m'
NC='\033[0m'

echo -e "${CYAN}=====================================================${NC}"
echo -e "${CYAN}🚀 Installing VortexOps Centralized Control Plane...${NC}"
echo -e "${CYAN}=====================================================${NC}"

# Check Docker & Docker Compose
if ! command -v docker &> /dev/null; then
    echo "📦 Docker not found. Installing Docker Engine..."
    curl -fsSL https://get.docker.com | sh
    sudo usermod -aG docker $USER
fi

echo "📦 Pulling and starting VortexOps via Docker Compose..."
docker compose up -d --build

echo -e "\n${GREEN}=====================================================${NC}"
echo -e "${GREEN}✅ VortexOps Control Plane is Live!${NC}"
echo -e "${GREEN}👉 Open Dashboard: http://$(curl -s ifconfig.me):3001/${NC}"
echo -e "${GREEN}=====================================================${NC}\n"
