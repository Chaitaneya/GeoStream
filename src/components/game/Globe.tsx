import { useEffect, useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import geojson from '../../assets/geo/countries.json';
import { useGameStore } from '../../store/useGameStore';
import { TrajectoryArc } from './TrajectoryArc';

interface GeoJsonFeature {
  type: string;
  properties: {
    ISO_A2?: string;
    ISO_A2_EH?: string;
    NAME?: string;
    NAME_LONG?: string;
    ADMIN?: string;
    CONTINENT?: string;
    REGION_UN?: string;
  };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: [number, number][][] | [number, number][][][];
  };
}

const geojsonTyped = (geojson as unknown) as {
  type: string;
  features: GeoJsonFeature[];
};

// Point-in-polygon checks for picking countries from UV coordinates
function isPointInPolygon(lng: number, lat: number, coordinates: [number, number][][]): boolean {
  const outerRing = coordinates[0];
  if (!outerRing) return false;
  let inside = false;
  for (let i = 0, j = outerRing.length - 1; i < outerRing.length; j = i++) {
    const xi = outerRing[i][0], yi = outerRing[i][1];
    const xj = outerRing[j][0], yj = outerRing[j][1];

    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function isPointInMultiPolygon(lng: number, lat: number, coordinates: [number, number][][][]): boolean {
  return coordinates.some((poly) => isPointInPolygon(lng, lat, poly));
}

export function Globe() {
  const globeGroupRef = useRef<THREE.Group>(null);
  const globeRef = useRef<THREE.Mesh>(null);
  const overlayRef = useRef<THREE.Mesh>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const overlayTextureRef = useRef<THREE.CanvasTexture>(null);
  const { size } = useThree();

  const isMobile = size.width < 768;

  // Load satellite textures from local /public/ directory (drei handles caching + Suspense)
  const { earthMap, bumpMap } = useTexture({
    earthMap: '/textures/earth-blue-marble.jpg',
    bumpMap: '/textures/earth-topology.png',
  });

  // Set proper color space on the earth texture
  useEffect(() => {
    earthMap.colorSpace = THREE.SRGBColorSpace;
    earthMap.anisotropy = 8;
  }, [earthMap]);

  // Retrieve game states and actions
  const hoveredCountry = useGameStore((state) => state.hoveredCountry);
  const selectedCountry = useGameStore((state) => state.selectedCountry);
  const currentRound = useGameStore((state) => state.currentRound);
  const isRevealing = useGameStore((state) => state.isRevealing);
  const trajectoryData = useGameStore((state) => state.trajectoryData);
  const setHoveredCountry = useGameStore((state) => state.setHoveredCountry);
  const selectCountry = useGameStore((state) => state.selectCountry);

  const targetCountryCode = currentRound?.targetCountryCode || null;
  const isRoundRevealed = currentRound?.isRevealed || false;

  // Precompute country bounding boxes for extremely fast lookups (O(1) bounding checks before raycast)
  const countryBounds = useMemo(() => {
    return geojsonTyped.features
      .map((f: GeoJsonFeature) => {
        let minLng = 180,
          maxLng = -180,
          minLat = 90,
          maxLat = -90;

        const processRing = (ring: [number, number][]) => {
          ring.forEach(([lng, lat]) => {
            if (lng < minLng) minLng = lng;
            if (lng > maxLng) maxLng = lng;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
          });
        };

        const geom = f.geometry;
        if (geom.type === 'Polygon') {
          processRing(geom.coordinates[0] as [number, number][]);
        } else if (geom.type === 'MultiPolygon') {
          const coords = geom.coordinates as [number, number][][][];
          coords.forEach((poly: [number, number][][]) => processRing(poly[0]));
        }

        return {
          code: (f.properties.ISO_A2 || f.properties.ISO_A2_EH || '').toUpperCase(),
          minLng,
          maxLng,
          minLat,
          maxLat,
          feature: f,
        };
      })
      .filter((c) => c.code && c.code !== '-99');
  }, []);

  // Spatial search for country code based on coordinates
  const findCountryAt = (lng: number, lat: number): string | null => {
    for (const c of countryBounds) {
      if (lng >= c.minLng && lng <= c.maxLng && lat >= c.minLat && lat <= c.maxLat) {
        const geom = c.feature.geometry;
        if (geom.type === 'Polygon') {
          if (isPointInPolygon(lng, lat, geom.coordinates as [number, number][][])) {
            return c.code;
          }
        } else if (geom.type === 'MultiPolygon') {
          if (isPointInMultiPolygon(lng, lat, geom.coordinates as [number, number][][][])) {
            return c.code;
          }
        }
      }
    }
    return null;
  };

  // ── Overlay Canvas (transparent, only draws highlighted countries) ──
  const overlayCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    return c;
  }, []);

  // Create HTML Canvas to procedurally generate a 2D cloud texture using fractal value noise
  const cloudsCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return c;

    const w = c.width;
    const h = c.height;

    // Create 2D grid value noise generator
    const grid: number[][] = [];
    const gridSize = 16;
    for (let i = 0; i <= gridSize; i++) {
      grid[i] = [];
      for (let j = 0; j <= gridSize; j++) {
        grid[i][j] = Math.random();
      }
    }

    const lerp = (a: number, b: number, t: number) => a + (b - a) * (3 * t * t - 2 * t * t * t);

    const noise = (x: number, y: number) => {
      const x0 = Math.floor(x) % gridSize;
      const x1 = (x0 + 1) % gridSize;
      const y0 = Math.floor(y) % gridSize;
      const y1 = (y0 + 1) % gridSize;
      const tx = x - Math.floor(x);
      const ty = y - Math.floor(y);
      return lerp(
        lerp(grid[x0][y0], grid[x1][y0], tx),
        lerp(grid[x0][y1], grid[x1][y1], tx),
        ty
      );
    };

    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    for (let y = 0; y < h; y++) {
      const lat = (1 - y / h) * 180 - 90;
      const latRad = (lat * Math.PI) / 180;
      // Drifting clouds denser at equator and 50 deg north/south, sparser at deserts (30 deg)
      const bandFactor = Math.abs(Math.sin(latRad * 3.2)) * 0.75 + 0.25;

      for (let x = 0; x < w; x++) {
        const nx = (x / w) * 18;
        const ny = (y / h) * 9;

        // 3 octaves of Fractal Brownian Motion
        let n = 0.55 * noise(nx, ny) +
                0.28 * noise(nx * 2, ny * 2) +
                0.17 * noise(nx * 4, ny * 4);

        n = n * 1.6 - 0.3; // contrast boost
        n = n * bandFactor;

        const idx = (y * w + x) * 4;
        if (n > 0.4) {
          const alpha = Math.min(235, Math.floor((n - 0.4) * 2.3 * 255));
          data[idx] = 255;
          data[idx + 1] = 255;
          data[idx + 2] = 255;
          data[idx + 3] = alpha;
        } else {
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
          data[idx + 3] = 0;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return c;
  }, []);

  // ── Repaint overlay canvas (transparent with only highlighted countries) ──
  useEffect(() => {
    const ctx = overlayCanvas.getContext('2d');
    if (!ctx) return;

    const w = overlayCanvas.width;
    const h = overlayCanvas.height;

    // Clear entirely transparent
    ctx.clearRect(0, 0, w, h);

    // Map longitude/latitude coordinates linearly to canvas pixel space
    const toCanvasCoords = (lng: number, lat: number) => {
      const x = ((lng + 180) / 360) * w;
      const y = ((90 - lat) / 180) * h;
      return [x, y];
    };

    const isRevealedState = isRoundRevealed || isRevealing;

    // Only draw countries that need highlighting
    geojsonTyped.features.forEach((feature: GeoJsonFeature) => {
      const props = feature.properties;
      const code = (props.ISO_A2 || props.ISO_A2_EH || '').toUpperCase();
      if (!code || code === '-99') return;

      const isTarget = code === targetCountryCode;
      const isGuess = code === selectedCountry;
      const isHovered = code === hoveredCountry;

      let fillStyle: string | null = null;
      let borderStyle: string | null = null;
      let fillAlpha = 0;

      if (isRevealedState) {
        if (isTarget) {
          fillStyle = 'rgba(34, 197, 94, 0.65)';   // Bright green
          borderStyle = '#4ade80';
          fillAlpha = 1;
        } else if (isGuess) {
          fillStyle = 'rgba(239, 68, 68, 0.6)';    // Bright red
          borderStyle = '#f87171';
          fillAlpha = 1;
        }
      } else {
        if (isGuess) {
          fillStyle = 'rgba(245, 158, 11, 0.55)';  // Selected amber
          borderStyle = '#fbbf24';
          fillAlpha = 1;
        } else if (isHovered) {
          fillStyle = 'rgba(212, 160, 85, 0.4)';   // Hovered warm
          borderStyle = 'rgba(232, 184, 104, 0.7)';
          fillAlpha = 1;
        }
      }

      // Skip countries that don't need highlighting — keep overlay transparent
      if (!fillStyle || fillAlpha === 0) return;

      ctx.fillStyle = fillStyle;
      ctx.strokeStyle = borderStyle || 'transparent';
      ctx.lineWidth = 1.2;

      const geom = feature.geometry;
      const drawPolygon = (ring: [number, number][]) => {
        if (ring.length < 3) return;
        ctx.beginPath();
        const [startX, startY] = toCanvasCoords(ring[0][0], ring[0][1]);
        ctx.moveTo(startX, startY);
        for (let i = 1; i < ring.length; i++) {
          const [x, y] = toCanvasCoords(ring[i][0], ring[i][1]);
          ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      };

      if (geom.type === 'Polygon') {
        drawPolygon(geom.coordinates[0] as [number, number][]);
      } else if (geom.type === 'MultiPolygon') {
        const coords = geom.coordinates as [number, number][][][];
        coords.forEach((poly: [number, number][][]) => {
          drawPolygon(poly[0]);
        });
      }
    });

    // Notify Three.js that overlay texture content has changed
    if (overlayTextureRef.current) {
      overlayTextureRef.current.needsUpdate = true;
    }
  }, [hoveredCountry, selectedCountry, targetCountryCode, isRoundRevealed, isRevealing, overlayCanvas]);

  // Handle raycast interactions (on the base globe mesh)
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (isRevealing || isRoundRevealed) return;

    if (e.uv) {
      const lng = e.uv.x * 360 - 180;
      const lat = e.uv.y * 180 - 90;
      const country = findCountryAt(lng, lat);
      if (country !== hoveredCountry) {
        setHoveredCountry(country);
      }
    }
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHoveredCountry(null);
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (isRevealing || isRoundRevealed) return;

    if (e.uv) {
      const lng = e.uv.x * 360 - 180;
      const lat = e.uv.y * 180 - 90;
      const country = findCountryAt(lng, lat);
      selectCountry(country);
    }
  };

  // Idle rotation animation
  useFrame((_, delta) => {
    // Rotate the entire group (globe, clouds, atmosphere, trajectory) together
    if (globeGroupRef.current) {
      if (!selectedCountry && !isRoundRevealed && !isRevealing) {
        globeGroupRef.current.rotation.y += delta * 0.04;
      }
    }
    // Drifting clouds: rotate the clouds mesh slightly faster for a dynamic overlay effect
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += delta * 0.006;
      cloudsRef.current.rotation.x += delta * 0.002;
    }
  });

  // ── Configurable Globe Sizing ──
  const GLOBE_SCALE_DESKTOP = 2.0;
  const GLOBE_SCALE_MOBILE = 1.5;
  const GLOBE_POSITION_DESKTOP: [number, number, number] = [1.2, 0, 0];
  const GLOBE_POSITION_MOBILE: [number, number, number] = [0, 0.4, 0];

  const globeScale = isMobile ? GLOBE_SCALE_MOBILE : GLOBE_SCALE_DESKTOP;
  const globePosition: [number, number, number] = isMobile ? GLOBE_POSITION_MOBILE : GLOBE_POSITION_DESKTOP;

  return (
    <group ref={globeGroupRef} position={globePosition}>
      {/* 3D Atmospheric Glow Shell (Fresnel outer halo) */}
      <mesh scale={[globeScale * 1.025, globeScale * 1.025, globeScale * 1.025]}>
        <sphereGeometry args={[1, 64, 64]} />
        <shaderMaterial
          vertexShader={`
            varying vec3 vNormal;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `}
          fragmentShader={`
            varying vec3 vNormal;
            void main() {
              float intensity = pow(max(0.0, 0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 2.0);
              gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity;
            }
          `}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          transparent={true}
        />
      </mesh>

      {/* 3D Globe Mesh — Photorealistic Satellite Texture */}
      <mesh
        ref={globeRef}
        scale={[globeScale, globeScale, globeScale]}
        onPointerMove={handlePointerMove}
        onPointerOut={handlePointerOut}
        onPointerDown={handlePointerDown}
      >
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          roughness={0.6}
          metalness={0.05}
          map={earthMap}
          bumpMap={bumpMap}
          bumpScale={0.04}
        />
      </mesh>

      {/* Transparent Overlay — Country Highlights */}
      <mesh
        ref={overlayRef}
        scale={[globeScale * 1.002, globeScale * 1.002, globeScale * 1.002]}
        raycast={() => null}
      >
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial
          transparent={true}
          depthWrite={false}
          blending={THREE.NormalBlending}
        >
          <canvasTexture
            ref={overlayTextureRef}
            attach="map"
            image={overlayCanvas}
            colorSpace={THREE.SRGBColorSpace}
          />
        </meshBasicMaterial>
      </mesh>

      {/* 3D Clouds Mesh (Procedural drifting fractal noise clouds) */}
      <mesh
        ref={cloudsRef}
        scale={[globeScale * 1.008, globeScale * 1.008, globeScale * 1.008]}
        raycast={() => null}
      >
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          transparent={true}
          opacity={0.35}
          depthWrite={false}
          blending={THREE.NormalBlending}
        >
          <canvasTexture
            attach="map"
            image={cloudsCanvas}
            colorSpace={THREE.SRGBColorSpace}
          />
        </meshStandardMaterial>
      </mesh>

      {/* Render the animated trajectory line if guess was submitted */}
      {trajectoryData && (
        <TrajectoryArc
          from={trajectoryData.from}
          to={trajectoryData.to}
          globeRadius={globeScale}
        />
      )}
    </group>
  );
}
