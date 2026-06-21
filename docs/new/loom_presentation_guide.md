# Loom Presentation Guide: GeoStream Backend & Architecture

This guide provides a professional framework, backend block diagram, and script to help you record a Loom video demonstrating the live stream engine and gameplay.

---

## 📹 Part 1: Loom Recording Process & Tips

1. **Setup**:
   - Keep your web browser open at `http://localhost:5173/`.
   - Open your browser's Developer Tools Console (`Option + Command + J` on macOS) so you can show the background pre-warming logs in real-time.
   - Start your screen recording with **Camera + Screen** enabled so your face is visible in the corner, which builds engagement.

2. **Pacing**:
   - **Introduction & Gameplay (30s)**: Introduce the game concept and lock/verify a single guess.
   - **Backend Explanation (90s)**: Open Developer Console logs, highlight background pre-warming, and explain the weighted queue, dual-gate check, and CORS blocklist circuit breaker.

---

## 📊 Part 2: Backend Architecture Diagram

This diagram visualizes how the data ingestion, validation queue, and dead channel/CORS blocklist layers interact in the background:

```mermaid
graph TD
    %% Ingestion Pipeline
    subgraph Ingestion [Data Ingestion Pipeline]
        A[iptv-org channels.json] & B[iptv-org streams.json] -->|Parallel Fetch| C[Join on Channel ID]
        C --> D{Sanitize & Filter}
        D -->|Skip NSFW, Closed, non-HLS| E[IndexedDB Cache localforage]
    end

    %% Pre-Warming Engine
    subgraph PreWarming [Pre-Warming & Telemetry Loop]
        F[Background Pre-warming Loop] -->|Read Queue Size < 20| G[Weighted Random Candidate Selection]
        E -->|Pool of Channels| G
        G -->|Avoid Blocklisted Domains| H{validateStream}
        
        %% Dual-Gate Validation
        subgraph DualGate [Dual-Gate Validation Check]
            H -->|Gate 1| I[Manifest Loaded MANIFEST_PARSED]
            I -->|Gate 2| J[Fragment Loaded FRAG_LOADED]
        end
        
        J -->|Both Gates Pass within 5s| K[Push to Validated Queue]
        J -->|Validation Fails or Times out| L[Record Attempt Telemetry]
        L --> M[CORS Blocklist IndexedDB]
        L --> N[Penalize Health Score -25]
    end

    %% Playback Viewport
    subgraph Playback [Player Viewport]
        K -->|Play Next Channel| O[Load next pre-warmed stream instantly]
        O --> P[Reset game board / next round]
    end

    classDef ing fill:#1a237e,stroke:#3b82f6,color:#fff;
    classDef pre fill:#2e303f,stroke:#c5a059,color:#fff;
    classDef play fill:#060d1a,stroke:#22ff88,color:#fff;
    class Ingestion,A,B,C,D,E ing;
    class PreWarming,F,G,H,I,J,L,M,N pre;
    class Playback,K,O,P play;
```

---

## 🎙️ Part 3: Loom Presentation Script

### **[0:00 - 0:30] Concept & Gameplay**
* **Visual**: Show yourself with the game screen open, a stream active, and the 3D globe rotating. Hover, click a country, and submit the guess.
* **Script**: 
  > "Hi everyone. Today I'm showcasing **GeoStream**—a 3D geographic deduction game where players identify the origin country of live global TV broadcasts. 
  > 
  > Looking at this video feed, we see a news broadcast. I'll rotate our 3D globe, select a country, and submit my guess. 
  > 
  > The system maps coordinates, triggers this glowing trajectory arc using the Haversine formula to show the offset, reveals the score, and immediately tunes to a new feed."

### **[0:30 - 1:10] Ingestion Pipeline & Weighted Queue**
* **Visual**: Open the browser Developer Tools Console to show active `Pre-warmed & added to queue` logs.
* **Script**: 
  > "Under the hood, we are handling hundreds of live video feeds. To prevent streaming buffer lags and dead channels, we built an automated background stream pre-warming engine.
  > 
  > On startup, our Ingestion Pipeline fetches the channels and streams databases from `iptv-org` in parallel, joins them, sanitizes NSFW/closed feeds, filters for HLS-compatible streams (`.m3u8`), and caches them into IndexedDB via localforage. 
  > 
  > A background loop runs continuously to maintain a pre-warmed buffer queue of up to 20 valid channels. It picks candidate streams using a **Weighted Random Selection** algorithm—prioritizing proven healthy streams and skipping blocklisted domains."

### **[1:10 - 2:00] Dual-Gate Validation & Circuit Breaker**
* **Visual**: Point to the pre-warming logs in console. Let a pre-warmed transition play instantly on next channel click.
* **Script**: 
  > "To guarantee that channels are actually alive and bypass CORS blocks, we validate candidates inside a hidden video element via a headless `Hls.js` instance using **Dual-Gate Validation**:
  > 
  > - **Gate 1 (Manifest check)**: Verifies the channel index file parses successfully.
  > - **Gate 2 (Fragment check)**: Plays the stream silently to ensure individual TS video segments can be loaded. This is critical, as many feeds allow manifest fetching but block the video segments due to geo-IP or sub-domain CORS locks.
  > 
  > If validation fails within a 5-second timeout, we log the error, deduct 25 points from the stream's health score, and add the domain to a persistent **CORS Blocklist** so future checks skip it instantly. If validation passes, it goes to the pre-warmed queue. 
  > 
  > When a player clicks 'Next Round', the player grabs the next item from this queue, loading a pre-verified live video instantly with zero buffering. Thanks for watching!"
