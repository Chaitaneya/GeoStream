import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { Starfield } from './Starfield';
import { Globe } from './Globe';

export function SpaceScene() {
  return (
    <div className="absolute inset-0 z-0 bg-[#050608] overflow-hidden select-none">
      <Canvas
        camera={{ position: [0, 0, 5.5], fov: 45 }}
        gl={{ antialias: true }}
      >
        {/* ── Multi-Light Setup for Full Globe Visibility ── */}
        
        {/* Ambient: Warm neutral base so no part is ever fully dark */}
        <ambientLight intensity={1.0} color="#d0d4e0" />
        
        {/* Key Light: Primary illumination from upper-right-front */}
        <directionalLight
          position={[6, 3, 8]}
          intensity={2.5}
          color="#f8faff"
        />
        
        {/* Fill Light: From left-front to soften shadows on the opposite side */}
        <directionalLight
          position={[-6, 1, 5]}
          intensity={2.0}
          color="#e8eaf0"
        />
        
        {/* Rim Light: From behind and above for edge definition */}
        <directionalLight
          position={[-3, 4, -6]}
          intensity={1.2}
          color="#94a3b8"
        />

        {/* Twinkling Starfield */}
        <Starfield />

        {/* 3D Photorealistic Globe (Suspense while satellite textures load) */}
        <Suspense fallback={null}>
          <Globe />
        </Suspense>

        {/* Interactive camera constraints */}
        <OrbitControls
          enableZoom={true}
          enablePan={false}
          minDistance={3.0}
          maxDistance={7.5}
          enableDamping={true}
          dampingFactor={0.06}
        />
      </Canvas>
    </div>
  );
}
export default SpaceScene;
