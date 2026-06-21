# GeoStream // 3D Geographic Stream Game

GeoStream is a high-fidelity, interactive 3D geographic deduction game built on top of live, public television broadcasts. Players study live unencrypted television feeds, hunt for geographic/linguistic clues, and lock in the source country on a rotating 3D space globe.

---

## 🎮 Core Gameplay Features

- **Interactive 3D Space Globe**: A political boundary globe built with **React Three Fiber (R3F)** and **Three.js** that auto-rotates, highlights political borders on cursor hover, and locks selections on click.
- **Dynamic Atmosphere & Clouds**: 
  - An **Atmospheric Fresnel Glow** shader rendering a glowing scattering ring on the outer edges of the planet.
  - A **Procedurally Generated Cloud Layer** using 2D fractal noise that drifts independently over the landmasses.
- **Realistic Biome Theming**: Earth countries styled naturally based on global geography—desert/arid tones (e.g. Sahara, Middle East, Australia), icy tundra (Greenland, Antarctica), and lush organic greens for other regions.
- **Bare CRT Video Monitor**: A flexible, resizable video viewport with authentic CSS/Shader retro CRT effects (barrel screen distortion, vignette, scanlines, and phosphor bleed).
- **Trajectory Arc Mapping**: Glowing animated 3D tubes calculating distance offset via the **Haversine formula** between guessed and actual transmission centroids.

---

## 📊 System Architecture & Engineering

To handle hundreds of global IPTV feeds without buffering or dead signals, GeoStream utilizes a custom background streaming engine:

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

### 1. Data Ingestion & Caching
Raw channel metadata and stream links are downloaded in parallel from the `iptv-org` repository. The data is joined, filtered to omit closed or NSFW feeds, narrowed exclusively to **HLS (.m3u8)** streams, and cached in **IndexedDB** using `localforage` (24-hour freshness lifespan).

### 2. Weighted Pre-Warming Queue
To keep game transitions instantaneous, a background validation loop keeps a buffer queue filled with up to 20 validated channels. Candidates are picked using **Weighted Random Selection** based on their historically recorded success telemetry (prioritizing high-health feeds and ignoring blocked domains).

### 3. Dual-Gate Stream Validation
Feeds are verified inside a hidden `<video>` element using a headless `Hls.js` instance before being queued:
- **Gate 1 (Manifest Verification)**: Checks if the manifest parsed successfully (`MANIFEST_PARSED`), confirming basic network reachability.
- **Gate 2 (Fragment Verification)**: Plays the stream silently to confirm the individual TS video segments are fetched successfully (`FRAG_LOADED`). This prevents loading manifests that appear healthy but fail to play due to Geo-IP blocks or CORS constraints.

If either gate fails within a 5-second window, the feed's health score is penalized by 25 points, and the domain is written to a persistent **CORS Blocklist** to skip it instantly in all future loops.

---

## 🛠️ Technology Stack

- **Core**: React 19, TypeScript, Vite
- **3D Graphics**: Three.js, React Three Fiber (R3F), `@react-three/drei`
- **Video Playback**: Hls.js (HTML5 HLS client)
- **Local Storage**: IndexedDB (managed via `localforage`)
- **Styling**: Vanilla CSS, TailwindCSS (for theme tokens)

---

## 🚀 Running Locally

1. **Clone & Install**:
   ```bash
   git clone <repository-url>
   cd <repository-directory>
   npm install
   ```

2. **Run Dev Server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser.

3. **Verify Build**:
   ```bash
   npm run build
   ```
