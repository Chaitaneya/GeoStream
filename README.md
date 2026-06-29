# GeoStream

<p align="center">
  <img src="public/app-logo.png" alt="GeoStream Logo" width="320" style="border-radius: 20px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);" />
</p>

<p align="center">
  <strong>An interactive 3D geographic deduction game powered by unencrypted live global TV broadcasts.</strong>
</p>

---

## 💡 Why We Built This (The Human Story)

Obscure regional TV broadcasts are a fascinating window into the world. If you tune into a local news feed from a small town in South America or a talk show in Eastern Europe, you instantly spot clues: billboard phone numbers, license plate styles, weather forecasts, distinct accents, and architectural patterns. It's the ultimate playground for geographic deduction (think *GeoGuessr* but for live media).

But building a game on top of raw IPTV feeds is an absolute nightmare:
- **CORS blocks** break video players constantly.
- **Dead links** lead to infinite spinning loaders.
- **Geo-IP restrictions** mean a stream might appear active, but refuse to serve actual video segments to your region.

We built **GeoStream** to solve these engineering challenges, creating an instantaneous, stable "channel surfing" engine and laying an interactive 3D WebGL game board right on top of it.

---

## 🛠️ How It Works (The Tech Breakdown)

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

### 1. The Dual-Gate Stream Validation Loop
To prevent the user from ever staring at a broken player, we run a background validation queue. The engine spawns headless `Hls.js` instances in the background to verify candidate feeds across two gates:
* **Gate 1 (Manifest Check)**: Assures basic network reachability by parsing the `.m3u8` manifest file (`MANIFEST_PARSED`).
* **Gate 2 (Segment/Fragment Check)**: Actually downloads the first video segment (`FRAG_LOADED`). This is crucial because many streams return a `200 OK` index but fail on segments due to regional Geo-IP blocking or server-side CORS limitations.
* **Failure Penalty & CORS Blocklist**: If a stream fails either gate within 5 seconds, it is penalized by 25 points, and its domain is added to an IndexedDB-backed **CORS Blocklist** to skip it instantly in all future rounds.

### 2. The 3D WebGL Globe & Raycasting
The game board is a custom-shaded political globe built using **React Three Fiber (R3F)** and **Three.js**:
* **NASA Blue Marble Texture**: The surface is wrapped in high-resolution NASA satellite imagery layered with a topology bump map for terrain depth.
* **Poly-Picking Raycaster**: The political borders are loaded from a highly simplified GeoJSON dataset. We map 2D coordinates on the sphere's surface back to latitude and longitude, running bounding-box checks followed by **Ray-Polygon intersection tests** to highlight and select countries in real-time.
* **Country Normalization**: IPTV registries use non-standard naming schemes (e.g., calling the UK "UK" instead of "GB"). We normalize all incoming channels to **ISO 3166-1 alpha-2** standard codes so that the video stream's actual origin matches the geometric shape on the globe.

### 3. Haversine Proximity Scoring
When you submit a guess, the game calculates the Great-Circle distance between the centroid of your guessed country and the actual broadcasting station using the **Haversine formula**:

$$d = 2r \arcsin\left(\sqrt{\sin^2\left(\frac{\Delta\phi}{2}\right) + \cos(\phi_1)\cos(\phi_2)\sin^2\left(\frac{\Delta\lambda}{2}\right)}\right)$$

Points are awarded dynamically:
* **Exact match**: 5,000 points.
* **Within 500 km**: 4,000 to 4,999 points (linear interpolation).
* **Beyond 5,000 km**: 0 points.
* A glowing 3D trajectory arc then animates on the globe connecting your guess to the actual origin.

---

## 💻 Tech Stack

- **Graphics**: Three.js, React Three Fiber (R3F), `@react-three/drei`
- **Frontend**: React 19, TypeScript, Vite
- **Storage**: IndexedDB (managed via `localforage` for performance)
- **Player**: Raw HTML5 Video + `Hls.js` engine
- **Styling**: Tailwind CSS & Vanilla CSS (custom CRT filter effects)

---

## 🚀 Getting Started

To run the game locally on your machine:

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Launch the Dev Server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser.

3. **Production Build**:
   ```bash
   npm run build
   ```
