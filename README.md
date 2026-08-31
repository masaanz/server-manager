# ⚡ VortexOps - Enterprise Multi-Server Management & Git CI/CD Control Plane

![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue.svg)
![React](https://img.shields.io/badge/React-18-61dafb.svg)
![Node.js](https://img.shields.io/badge/Node.js-22-green.svg)
![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748.svg)
![Architecture](https://img.shields.io/badge/Architecture-Agentless%20SSH-brightgreen.svg)
![Security](https://img.shields.io/badge/Security-AES--256--GCM-orange.svg)

VortexOps is a high-performance, self-hosted, centralized server management dashboard and Git CI/CD automation daemon. It provides complete agentless orchestration of Linux VPS fleets, Docker containers, Nginx reverse proxies, SSL certificates, Cloudflare DNS, remote database exploration, firewall/Fail2ban security, and automated deployments.

---

## 🏛️ System Architecture & Engineering Documentation

A comprehensive technical architecture document with detailed system topology, sequence diagrams, and mathematical cryptosystem definitions is available in:

👉 **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)**

### Key Architectural Pillars:
1. **Agentless SSH Fleet Engine:** Stateful connection pooling, keepalive management, and prioritized concurrency rate limiting (BullMQ / Priority Queue).
2. **Zero-Knowledge Field-Level Encryption:** Sensitive credentials (SSH private keys, webhook secrets, `.env` variables) are encrypted at rest using **AES-256-GCM** with authenticated data tags.
3. **Event-Driven Real-Time Telemetry:** Multi-tenant WebSocket Pub/Sub event bus for live sub-second metric sparklines, terminal PTY sessions, and deployment log streaming.
4. **High Availability & Failover:** Active-Passive multi-region architecture with Raft/Consul distributed consensus and Anycast DNS routing.

---

## 🚀 Quick Start Guide

### 1. Prerequisites
- Node.js >= 20.0.0
- npm or pnpm
- Git

### 2. Backend Daemon Setup
```bash
cd server
cp .env.example .env  # Configure PORT, MASTER_ENCRYPTION_KEY, JWT_SECRET
npm install
npm run db:push       # Synchronize Prisma schema
npm run db:seed       # Initialize default data
npm run dev           # Start daemon on http://localhost:3001
```

### 3. Frontend Web Dashboard Setup
```bash
# In the root project directory
npm install
npm run dev           # Start Vite development server on http://localhost:5173
```

---

## 🛠️ Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Lucide Icons, xterm.js, Chart.js.
- **Backend:** Node.js, Express, TypeScript, `ssh2` (Agentless SSHv2 Engine), `ws` (WebSockets), Prisma ORM.
- **Database:** PostgreSQL / SQLite (Multi-provider compatible).
- **Security:** AES-256-GCM AEAD, PBKDF2/SHA256, TOTP 2FA, Helmet, CORS, RBAC Middleware.

---

## 📄 License

MIT License © 2026 VortexOps Team.
