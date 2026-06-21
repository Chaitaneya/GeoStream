import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// ── Multi-layer Starfield with varied sizes and colors ──

// Layer 1: Distant small stars (background)
const smallCount = 2000;
const smallPositions = new Float32Array(smallCount * 3);
const smallColors = new Float32Array(smallCount * 3);
for (let i = 0; i < smallCount; i++) {
  const r = 100 + Math.random() * 120;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(Math.random() * 2 - 1);
  smallPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  smallPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  smallPositions[i * 3 + 2] = r * Math.cos(phi);
  // Varied star colors: white, blue-white, warm yellow
  const colorChoice = Math.random();
  if (colorChoice < 0.6) {
    // White stars
    smallColors[i * 3] = 0.85 + Math.random() * 0.15;
    smallColors[i * 3 + 1] = 0.88 + Math.random() * 0.12;
    smallColors[i * 3 + 2] = 0.95 + Math.random() * 0.05;
  } else if (colorChoice < 0.8) {
    // Blue-ish stars
    smallColors[i * 3] = 0.6 + Math.random() * 0.15;
    smallColors[i * 3 + 1] = 0.7 + Math.random() * 0.15;
    smallColors[i * 3 + 2] = 0.95 + Math.random() * 0.05;
  } else {
    // Warm yellow/orange stars
    smallColors[i * 3] = 0.95 + Math.random() * 0.05;
    smallColors[i * 3 + 1] = 0.8 + Math.random() * 0.15;
    smallColors[i * 3 + 2] = 0.5 + Math.random() * 0.2;
  }
}

// Layer 2: Brighter mid-range stars
const midCount = 400;
const midPositions = new Float32Array(midCount * 3);
const midColors = new Float32Array(midCount * 3);
for (let i = 0; i < midCount; i++) {
  const r = 60 + Math.random() * 100;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(Math.random() * 2 - 1);
  midPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  midPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
  midPositions[i * 3 + 2] = r * Math.cos(phi);
  const colorChoice = Math.random();
  if (colorChoice < 0.5) {
    midColors[i * 3] = 0.9; midColors[i * 3 + 1] = 0.92; midColors[i * 3 + 2] = 1.0;
  } else if (colorChoice < 0.8) {
    midColors[i * 3] = 1.0; midColors[i * 3 + 1] = 0.85; midColors[i * 3 + 2] = 0.6;
  } else {
    midColors[i * 3] = 0.7; midColors[i * 3 + 1] = 0.8; midColors[i * 3 + 2] = 1.0;
  }
}

export function Starfield() {
  const smallRef = useRef<THREE.Points>(null);
  const midRef = useRef<THREE.Points>(null);

  // Nebula glow sprites — subtle colored fog patches
  const nebulaSprites = useMemo(() => {
    const sprites: { position: [number, number, number]; color: string; scale: number; opacity: number }[] = [];
    const nebulaColors = ['#1a237e', '#4a148c', '#0d47a1', '#1b5e20', '#b71c1c'];
    for (let i = 0; i < 8; i++) {
      const r = 80 + Math.random() * 60;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      sprites.push({
        position: [
          r * Math.sin(phi) * Math.cos(theta),
          r * Math.sin(phi) * Math.sin(theta),
          r * Math.cos(phi),
        ] as [number, number, number],
        color: nebulaColors[Math.floor(Math.random() * nebulaColors.length)],
        scale: 15 + Math.random() * 25,
        opacity: 0.03 + Math.random() * 0.05,
      });
    }
    return sprites;
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (smallRef.current) {
      smallRef.current.rotation.y = t * 0.002;
      smallRef.current.rotation.x = t * 0.0008;
    }
    if (midRef.current) {
      midRef.current.rotation.y = t * 0.003;
      midRef.current.rotation.x = t * 0.001;
    }
  });

  return (
    <>
      {/* Small background stars */}
      <points ref={smallRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[smallPositions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[smallColors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.15}
          sizeAttenuation={true}
          transparent={true}
          opacity={0.6}
          vertexColors={true}
        />
      </points>

      {/* Mid-range brighter stars */}
      <points ref={midRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[midPositions, 3]}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[midColors, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.3}
          sizeAttenuation={true}
          transparent={true}
          opacity={0.75}
          vertexColors={true}
        />
      </points>

      {/* Nebula glow patches — subtle colored fog in deep space */}
      {nebulaSprites.map((nebula, i) => (
        <mesh key={i} position={nebula.position}>
          <sphereGeometry args={[nebula.scale, 16, 16]} />
          <meshBasicMaterial
            color={nebula.color}
            transparent={true}
            opacity={nebula.opacity}
            side={THREE.BackSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}
export default Starfield;
