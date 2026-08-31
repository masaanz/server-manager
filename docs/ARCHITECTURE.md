# 🏛️ VortexOps System Architecture & Technical Design Specification

> **Version:** 2.4.0-Enterprise  
> **Status:** Production-Ready Architecture Specification  
> **Classification:** Engineering & Stakeholder Technical Reference  
> **Author:** VortexOps Core Architecture Team  

---

## 📑 Daftar Isi (Table of Contents)
1. [Ringkasan Eksekutif & Prinsip Desain](#1-ringkasan-eksekutif--prinsip-desain)
2. [Topologi Sistem & Diagram Arsitektur Tingkat Tinggi](#2-topologi-sistem--diagram-arsitektur-tingkat-tinggi)
3. [Kedalaman Teknis: Skalabilitas Koneksi SSH (Agentless Fleet Engine)](#3-kedalaman-teknis-skalabilitas-koneksi-ssh-agentless-fleet-engine)
   - 3.1. *Connection Pooling & Multiplexing Channel Lifecycle*
   - 3.2. *Distributed Concurrency Limiter & Worker Priority Queue*
   - 3.3. *Backpressure & Jittered Telemetry Polling*
4. [Kelengkapan Keamanan: Perlindungan Data at Rest (Field-Level Encryption)](#4-kelengkapan-keamanan-perlindungan-data-at-rest-field-level-encryption)
   - 4.1. *Kriptografi AES-256-GCM & Authenticated Encryption (AEAD)*
   - 4.2. *Envelope Encryption & Key Hierarchy Management (KEK & DEK)*
   - 4.3. *Blind Indexing & Searchable Encrypted Fields*
   - 4.4. *Zero-Knowledge Memory Scrubbing & Secret Sanitization*
5. [Kesiapan Implementasi: Arsitektur Data Real-Time (Event-Driven Pipeline)](#5-kesiapan-implementasi-arsitektur-data-real-time-event-driven-pipeline)
   - 5.1. *Topologi Event Bus Pub/Sub (Redis & Memory Multiplexer)*
   - 5.2. *WebSocket Gateway & Room-Based Multi-Tenant Subscriptions*
   - 5.3. *Client-Side Performance Optimization (Batching & xterm.js Rendering)*
6. [High Availability (HA), Multi-Region Redundancy & Failover](#6-high-availability-ha-multi-region-redundancy--failover)
   - 6.1. *Active-Passive Master Control Plane & Raft/Consul Leader Election*
   - 6.2. *Split-Brain Protection & Database Replication*
   - 6.3. *Geo-Distributed Edge Proxies & Anycast DNS Routing*
7. [Matriks Keamanan & Model Ancaman (Threat Modeling & OWASP Top 10)](#7-matriks-keamanan--model-ancaman-threat-modeling--owasp-top-10)
8. [Struktur Kode & Pola Implementasi (Implementation Code Blueprint)](#8-struktur-kode--pola-implementasi-implementation-code-blueprint)

---

## 1. Ringkasan Eksekutif & Prinsip Desain

**VortexOps** dirancang sebagai *Modern Multi-Server Management & Git CI/CD Control Plane* mandiri (*self-hosted*). Sistem ini memungkinkan tim DevOps mengelola ratusan armada Linux VPS, kontainer Docker, reverse proxy Nginx/SSL, DNS Cloudflare, database, firewall UFW/Fail2ban, serta pipeline otomatisasi Git dalam satu antarmuka terpadu.

### 🎯 Prinsip Arsitektur Utama:
- **Zero-Footprint Agentless Onboarding:** Tidak mewajibkan instalasi software agen di server target. Seluruh orkestrasi dan telemetri berjalan via protokol SSHv2 terenkripsi.
- **Defense in Depth & Zero-Knowledge Storage:** Kredensial penting (SSH private keys, webhook secrets, environment variables) selalu dienkripsi pada tingkat *field* sebelum menyentuh media penyimpanan.
- **Non-Blocking Reactive Concurrency:** Operasi I/O berat dan eksekusi SSH terisolasi di dalam *worker queue* dengan pembatasan konkurensi dinamis guna menjaga stabilitas Master Node.
- **Sub-Second Real-Time Observability:** Telemetri metrik dan streaming log terminal dipancarkan menggunakan arsitektur *event-driven* berbasis WebSockets.

---

## 2. Topologi Sistem & Diagram Arsitektur Tingkat Tinggi

Sistem terbagi ke dalam empat lapisan arsitektur independen:

```mermaid
flowchart TB
    subgraph Client_Layer["1. Client Presentation Layer"]
        Browser["React 18 SPA (Vite + TS + Tailwind)"]
        TerminalUI["Virtual PTY Terminal (xterm.js + WebSockets)"]
        DashboardUI["Live Metrics & Telemetry Sparklines"]
    end

    subgraph Edge_Security["2. Edge & Security Ingress"]
        Cloudflare["Cloudflare Anycast DNS + WAF + DDoS Mitigation"]
        NginxIngress["Reverse Proxy Gateway & TLS 1.3 Termination"]
    end

    subgraph Master_Control_Plane["3. Master Node Control Plane (Node.js/Express)"]
        API["Express REST API (Auth, CRUD, Audit)"]
        WSGateway["WebSocket Gateway (/ws - Pub/Sub Hub)"]
        CryptoVault["AES-256-GCM Cryptographic Vault"]
        QueueEngine["BullMQ / Concurrency Priority Queue"]
        PoolManager["SSH Connection Pooler & LRU Cache"]
        Scheduler["Background Scheduler & Uptime Monitor"]
    end

    subgraph Storage_Layer["4. Storage & State Layer"]
        DB[(PostgreSQL / SQLite Database - Encrypted at Rest)]
        RedisCache[(Redis Pub/Sub & Job Queue State)]
        S3Vault[(S3 / Cloudflare R2 Backup Vault)]
    end

    subgraph Server_Fleet["5. Remote Managed Fleet (Agentless Nodes)"]
        Node1["Production VPS (Singapore - SG1)"]
        Node2["Staging VPS (US East - NYC)"]
        NodeN["Edge Docker VPS (Frankfurt - FRA)"]
    end

    Browser <--> Cloudflare
    Cloudflare <--> NginxIngress
    NginxIngress <--> API
    NginxIngress <--> WSGateway

    API <--> CryptoVault
    CryptoVault <--> DB
    QueueEngine <--> RedisCache
    WSGateway <--> RedisCache

    Scheduler --> QueueEngine
    QueueEngine --> PoolManager
    PoolManager -- "SSHv2 Multiplexed Tunnel (Port 22)" --> Node1
    PoolManager -- "SSHv2 Multiplexed Tunnel (Port 22)" --> Node2
    PoolManager -- "SSHv2 Multiplexed Tunnel (Port 22)" --> NodeN
```

---

## 3. Kedalaman Teknis: Skalabilitas Koneksi SSH (Agentless Fleet Engine)

Arsitektur *Agentless* menggunakan protokol SSHv2 sebagai kanal transportasi utama. Tanpa optimasi yang tepat, eksekusi SSH serentak pada ratusan VPS dapat menimbulkan overhead memori signifikan dan kejenuhan file descriptor (*FD exhaustion*).

```mermaid
sequenceDiagram
    autonumber
    participant Task as Scheduled Job / User Request
    participant Queue as Concurrency Limiter (Priority Queue)
    participant Pool as SSH Connection Pooler
    participant VPS as Remote VPS Node

    Task->>Queue: Enqueue command (Priority: Normal/High)
    Queue->>Queue: Check active executions (< maxGlobalConcurrency)
    Queue->>Pool: Acquire Connection (username@ip:port)
    
    alt Connection in Pool & Alive
        Pool->>Pool: Reuse existing Client session
    else Connection Not Found / Dead
        Pool->>VPS: Establish TCP + SSH Handshake (Keep-Alive: 10s)
        VPS-->>Pool: SSH Ready
        Pool->>Pool: Store in Pool with LRU Timestamp
    end

    Pool->>VPS: Open SSH Exec Channel (Multiplexed over TCP)
    VPS-->>Pool: Stream stdout/stderr
    Pool-->>Queue: Command Execution Result (stdout, exitCode)
    Queue-->>Task: Return Result
    Pool->>Pool: Decrement activeExecutions & Update lastUsedAt
```

### 3.1. Connection Pooling & Multiplexing Channel Lifecycle
1. **Kanal Multiplexing (RFC 4254):** Satu koneksi TCP SSH yang terotentikasi mampu membuka banyak kanal *exec* independen secara bersamaan (*session multiplexing*), memangkas *handshake latency* dari 300ms menjadi < 10ms per perintah.
2. **LRU Eviction & Idle Reaper:** Koneksi yang tidak memiliki aktivitas eksekusi selama `IDLE_TIMEOUT_MS` (standar 60 detik) akan ditutup secara aman oleh daemon *reaper* guna mencegah kebocoran memori.
3. **Heartbeat Probing:** Pengaturan `keepaliveInterval: 10000ms` dan `keepaliveCountMax: 3` menjaga koneksi tetap hidup melintasi NAT/Stateful Firewall.

### 3.2. Distributed Concurrency Limiter & Worker Priority Queue
- **Batas Konkurensi Global:** Master node membatasi eksekusi paralel maksimum (`MAX_GLOBAL_CONCURRENT_SSH = 40-100`) per worker process.
- **Sistem Prioritas 3 Tingkat:**
  - `Priority 10 (Urgent/Interactive):` Sesi Terminal PTY langsung, emergency reboot, trigger manual deploy.
  - `Priority 5 (Normal):` Sinkronisasi kontainer Docker, reload Nginx, eksekusi query database remote.
  - `Priority 1 (Low/Background):` Polling metrik CPU/RAM berkala, backup file terjadwal.

### 3.3. Backpressure & Jittered Telemetry Polling
Guna mencegah fenomena *Thundering Herd Problem* pada detik ke-00 setiap menit:
- Waktu polling setiap server diberikan *pseudo-random jitter* ($\pm 5$ detik).
- Jika queue load mencapai ambang batas 80%, polling telemetri non-kritis akan otomatis ditunda (*backpressure shedding*).

---

## 4. Kelengkapan Keamanan: Perlindungan Data at Rest (Field-Level Encryption)

Menyimpan Private SSH Key dan token API dalam format teks biasa (*plaintext*) di database merupakan kerentanan fatal. VortexOps menerapkan **Zero-Knowledge Field-Level Encryption**.

```mermaid
flowchart LR
    subgraph Encryption_Process["Enkripsi Sebelum Simpan (Write Pipeline)"]
        Plaintext["Plaintext (SSH Private Key / Token)"]
        IVGen["Generate Cryptographic IV (16 Bytes)"]
        MasterKey["Master Key KEK (Env/Vault)"]
        AESCipher["AES-256-GCM Cipher"]
        PayloadBuild["Format: IV : AuthTag : Ciphertext"]
        DBStore[(Database Column: encryptedAuthData)]

        Plaintext --> AESCipher
        IVGen --> AESCipher
        MasterKey --> AESCipher
        AESCipher --> PayloadBuild
        PayloadBuild --> DBStore
    end
```

### 4.1. Kriptografi AES-256-GCM & Authenticated Encryption (AEAD)
- **Mode Operasi:** Menggunakan *Galois/Counter Mode (GCM)* yang menyediakan enkripsi terotentikasi (*Authenticated Encryption with Associated Data - AEAD*).
- **Integritas Data:** Setiap enkripsi menghasilkan `Auth Tag (16 bytes)`. Jika payload di dalam database diubah oleh pihak ketiga, proses dekripsi akan langsung menolak payload dan memicu security alert.
- **Format Payload:**
  $$\text{Payload} = \text{Hex}(IV_{16\text{B}}) + \text{":"} + \text{Hex}(AuthTag_{16\text{B}}) + \text{":"} + \text{Hex}(Ciphertext)$$

### 4.2. Envelope Encryption & Key Hierarchy Management
- **Key Encryption Key (KEK / Master Key):** Disimpan secara independen di environment variable terisolasi atau integrasi Hardware Security Module (HSM) / HashiCorp Vault.
- **Data Encryption Key (DEK):** Diturunkan menggunakan fungsi derivasi kriptografi *PBKDF2-HMAC-SHA256* (100.000 iterasi) atau *HKDF*.

### 4.3. Blind Indexing & Searchable Encrypted Fields
Untuk kolom yang memerlukan pencarian (misalnya pencarian berdasarkan *Fingerprint SSH Key* atau *Webhook Token*):
- Kolom asli disimpan dalam bentuk terenkripsi AES-256-GCM.
- Kolom pencarian (*lookup index*) diisi dengan **HMAC-SHA256** dari teks asli menggunakan salt rahasia, memungkinkan operasi `SELECT ... WHERE token_hash = ?` secara instan tanpa pernah mendekripsi data di memory database engine.

### 4.4. Zero-Knowledge Memory Scrubbing & Secret Sanitization
- API Controller secara otomatis menghapus atribut `encryptedAuthData` dari seluruh respons JSON serialisasi sebelum dikirimkan ke klien browser.
- Buffer sensitif di memory Node.js di-overwrite (*zero-filled*) setelah eksekusi SSH selesai.

---

## 5. Kesiapan Implementasi: Arsitektur Data Real-Time (Event-Driven Pipeline)

```mermaid
flowchart TD
    subgraph Sources["Event Sources"]
        MetricPoller["Telemetry Scraper"]
        GitDeploy["Git CI/CD Pipeline"]
        TerminalPTY["SSH Interactive PTY"]
        Fail2banWatcher["Fail2ban / UFW Security Monitor"]
    end

    subgraph Event_Bus["Distributed Event Bus (Redis / Memory Hub)"]
        Hub["EventHub Multi-Channel Multiplexer"]
        ChannelMetrics["Channel: server:{id}:metrics"]
        ChannelDeploy["Channel: deploy:{id}:logs"]
        ChannelSecurity["Channel: security:alerts"]
    end

    subgraph WebSocket_Gateway["WebSocket Gateway Cluster (/ws)"]
        WS1["WS Connection Worker 1"]
        WS2["WS Connection Worker 2"]
    end

    subgraph Client_Subscribers["Client Frontend (React)"]
        XtermUI["xterm.js PTY Buffer (Debounced 50ms)"]
        MetricCharts["Sparklines & Live Gauges"]
        ToastAlerts["Real-Time Security Notifications"]
    end

    MetricPoller --> ChannelMetrics
    GitDeploy --> ChannelDeploy
    Fail2banWatcher --> ChannelSecurity
    TerminalPTY <--> WS1

    ChannelMetrics --> Hub
    ChannelDeploy --> Hub
    ChannelSecurity --> Hub

    Hub --> WS1
    Hub --> WS2

    WS1 --> XtermUI
    WS1 --> MetricCharts
    WS2 --> ToastAlerts
```

### 5.1. Topologi Event Bus Pub/Sub
- Komponen backend berkomunikasi secara *asynchronous* melalui `EventHub`.
- Format pesan standar menggunakan payload terstruktur:
  ```typescript
  interface HubEvent<T> {
    channel: string;       // e.g. "server:srv_01:metrics"
    event: string;         // e.g. "telemetry_update", "log_chunk"
    data: T;               // Payload data
    timestamp: string;     // ISO-8601 Timestamp
  }
  ```

### 5.2. WebSocket Gateway & Room-Based Subscriptions
- Handshake WebSocket memvalidasi token JWT pengguna.
- Klien browser dapat mendaftar (*subscribe*) atau membatalkan langganan (*unsubscribe*) ke topik tertentu secara dinamis tanpa memutuskan koneksi socket utama.

### 5.3. Client-Side Performance Optimization (UI Smoothness)
- **Terminal Batching:** Output SSH PTY berkecepatan tinggi (misal `npm install` atau `docker build`) digabungkan ke dalam micro-buffer (50ms) sebelum dituliskan ke `xterm.js`, mencegah pembekuan UI thread (*main thread blocking*).
- **Canvas / WebGL Acceleration:** Virtual terminal memanfaatkan renderer GPU WebGL untuk merender ribuan baris log per detik pada 60 FPS.

---

## 6. High Availability (HA), Multi-Region Redundancy & Failover

Untuk implementasi enterprise dengan SLA 99.99%, VortexOps mendukung deployment *Multi-Master High Availability*.

```mermaid
flowchart TD
    subgraph Ingress_Layer["Global Anycast Ingress"]
        AnycastDNS["Cloudflare Load Balancer / Geo-DNS"]
    end

    subgraph Region_Primary["Primary Region (e.g. ap-southeast-1)"]
        MasterA["Master Node A (Active Leader)"]
        PostgresPrimary[(PostgreSQL Primary - Read/Write)]
        RedisA[(Redis Sentinel / Cluster)]
    end

    subgraph Region_Secondary["Secondary Region (e.g. us-east-1)"]
        MasterB["Master Node B (Standby Follower)"]
        PostgresReplica[(PostgreSQL Replica - Read Only)]
        RedisB[(Redis Async Replica)]
    end

    subgraph Consensus["Distributed Consensus"]
        RaftEngine["Consul / Raft Consensus Cluster (Heartbeat & Leader Election)"]
    end

    AnycastDNS -- "Active Traffic" --> MasterA
    AnycastDNS -. "Failover Traffic" .-> MasterB

    MasterA <--> RaftEngine
    MasterB <--> RaftEngine

    PostgresPrimary -- "Streaming WAL Replication" --> PostgresReplica
    RedisA -- "Replication" --> RedisB
```

### 6.1. Active-Passive Master Control Plane & Leader Election
- Menggunakan protokol konsensus terdistribusi (**Raft** via HashiCorp Consul atau Redis Sentinel) untuk memantau kesehatan node aktif.
- **Leader Election:** Node Master A bertindak sebagai *Leader* yang memegang hak eksekusi cron scheduler dan antrean worker. Node Master B bertindak sebagai *Standby Replica*.

### 6.2. Mekanisme Failover Otomatis & Split-Brain Protection
- **Heartbeat & Quorum:** Jika Master A gagal merespons heartbeat selama $3 \times 5000\text{ms}$, kluster konsensus menyatakan Master A mati (*dead*).
- **Quorum Requirement ($\frac{N}{2} + 1$):** Promosi node standby hanya dapat dilakukan jika disetujui mayoritas node untuk mencegah kondisi *Split-Brain*.
- **Database Promotion:** PostgreSQL Standby dipromosikan menjadi *Read-Write Primary* melalui pg_ctl/Patroni secara otomatis.

### 6.3. Geo-Distributed Edge Proxies & Anycast DNS
- Cloudflare Load Balancing memonitor endpoint `/api/health` di kedua region secara berkala.
- Jika Region Primary down, trafik HTTP dan WebSocket dialihkan secara otomatis ke Region Secondary dalam waktu $< 3$ detik.

---

## 7. Matriks Keamanan & Model Ancaman (Threat Modeling)

| Kategori Ancaman | Skenario Risiko | Mitigasi Desain VortexOps |
| :--- | :--- | :--- |
| **Data Breach / Dump Leak** | File database SQLite / PostgreSQL tercuri oleh pihak tidak berwenang | Seluruh private key, API token, dan credential `.env` dienkripsi dengan **AES-256-GCM** + Master Key terisolasi. |
| **SSRF (Server-Side Request Forgery)** | Fitur Uptime Monitor atau Webhook dipaksa melakukan scanning IP internal VPC (e.g. `169.254.169.254`) | Implementasi *IP Blacklisting filter* untuk range private RFC 1918 & AWS metadata endpoint sebelum melakukan request HTTP. |
| **Brute Force SSH & API** | Percobaan login massal ke panel atau server managed fleet | Rate limiting Express (`express-rate-limit`), proteksi 2FA (TOTP RFC 6238), dan sinkronisasi otomatis ke Fail2ban remote jail. |
| **Tampering & Replay Attack** | Modifikasi payload Webhook GitHub/GitLab saat transit | Validasi kriptografi HMAC-SHA256 signature pada setiap payload ingress webhook sebelum memproses deploy. |
| **Privilege Escalation** | Pengguna dengan peran *Developer* mencoba menghapus server node | Role-Based Access Control (RBAC) ketat di level middleware (`SUPERADMIN`, `ADMIN`, `DEVELOPER`, `CLIENT`) dan immutable Audit Logging. |

---

## 8. Struktur Kode & Pola Implementasi (Implementation Code Blueprint)

Struktur direktori backend yang mengimplementasikan arsitektur ini:

```bash
server/src/
├── config/             # Environment & Security Configuration
├── controllers/        # REST Endpoint Handlers (Thin Controllers)
│   ├── auth.controller.ts
│   ├── deploy.controller.ts
│   ├── docker.controller.ts
│   ├── security.controller.ts
│   └── server.controller.ts
├── lib/                # Core Architecture Engine
│   ├── crypto.ts       # AES-256-GCM Cryptographic Vault
│   ├── prisma.ts       # Database Client Instance
│   ├── scheduler.ts    # Jittered Telemetry & Uptime Monitor
│   ├── ssh.ts          # High-Level SSH Execution Engine
│   └── ssh-pool.ts     # Connection Pool & Concurrency Limiter
├── middleware/         # Auth, RBAC, Rate Limiting & Input Validation
├── routes/             # Express API Route Declarations
└── ws/                 # Real-Time WebSocket Infrastructure
    ├── event-hub.ts    # Multi-Tenant Pub/Sub Broadcaster
    └── terminal.ws.ts  # Agentless SSH PTY Session Streamer
```

---

## 9. Kesimpulan & Roadmap Verifikasi

Dokumen arsitektur ini menjamin bahwa **VortexOps** memiliki landasan teknis yang sangat solid, aman, dan berdaya tahan tinggi (*resilient*). Dengan penggabungan **SSH Connection Pooling**, **Enkripsi Kredensial AES-256-GCM**, **Event-Driven WebSocket Hub**, serta **Strategi Failover Multi-Region**, sistem ini siap dioperasikan dalam skala produksi enterprise.
