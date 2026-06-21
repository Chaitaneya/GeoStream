import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface TrajectoryArcProps {
  from: { lat: number; lng: number };
  to: { lat: number; lng: number };
  globeRadius?: number;
}

// Convert Lat/Lng coordinates to 3D sphere coordinate space
function latLngToVector3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lng + 180) * Math.PI) / 180;

  return new THREE.Vector3(
    -radius * Math.cos(theta) * Math.sin(phi),
    radius * Math.cos(phi),
    radius * Math.sin(theta) * Math.sin(phi)
  );
}

export function TrajectoryArc({ from, to, globeRadius = 2.0 }: TrajectoryArcProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const startTime = useRef<number | null>(null);
  const materialRef = useRef<THREE.MeshBasicMaterial>(null);

  // Compute 3D points and tube geometry
  const { curve, totalSegments } = useMemo(() => {
    const pStart = latLngToVector3(from.lat, from.lng, globeRadius);
    const pEnd = latLngToVector3(to.lat, to.lng, globeRadius);

    // Midpoint between start and end
    const pMid = new THREE.Vector3().addVectors(pStart, pEnd).multiplyScalar(0.5);
    
    // Calculate arc height based on distance
    const distance = pStart.distanceTo(pEnd);
    const arcHeight = Math.max(0.15, distance * 0.3);
    
    // Extrude midpoint outward along its normal to arc above the surface
    pMid.normalize().multiplyScalar(globeRadius + arcHeight);

    // Create Bezier Curve
    const bezierCurve = new THREE.QuadraticBezierCurve3(pStart, pMid, pEnd);

    return {
      curve: bezierCurve,
      totalSegments: 64,
    };
  }, [from.lat, from.lng, to.lat, to.lng, globeRadius]);

  // Animate draw-in by scaling the tube
  useFrame((state) => {
    if (!meshRef.current) return;
    
    if (startTime.current === null) {
      startTime.current = state.clock.getElapsedTime();
    }

    const duration = 1.8;
    const elapsed = state.clock.getElapsedTime() - startTime.current;
    const progress = Math.min(1.0, elapsed / duration);

    // Scale along the length (X axis of tube) to simulate draw-in
    // The tube is generated along the curve, so we use draw range on the geometry
    const geometry = meshRef.current.geometry;
    if (geometry) {
      const totalIndices = geometry.index ? geometry.index.count : 0;
      const drawCount = Math.floor(progress * totalIndices);
      geometry.setDrawRange(0, drawCount);
    }

    // Pulse glow effect
    if (materialRef.current) {
      const pulse = 0.7 + 0.3 * Math.sin(state.clock.getElapsedTime() * 4);
      materialRef.current.opacity = pulse;
    }
  });

  return (
    <mesh ref={meshRef}>
      <tubeGeometry args={[curve, totalSegments, 0.02, 8, false]} />
      <meshBasicMaterial
        ref={materialRef}
        color="#f59e0b"
        transparent={true}
        opacity={0.9}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}
