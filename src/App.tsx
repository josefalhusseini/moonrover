import { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, Text, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

const STONES = [...Array(25)].map((_, i) => ({
  id: i,
  pos: [Math.random() * 60 - 30, 0, Math.random() * 60 - 30] as [number, number, number],
  size: Math.random() * 1.2 + 0.5,
}));


function Rover({ position, rotation, color, label, isGhost = false }: any) {
  const group = useRef<THREE.Group>(null);
  
  useFrame(() => {
    if (group.current) {
      group.current.position.lerp(new THREE.Vector3(...position), 0.1);
      group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, rotation, 0.1);
    }
  });

  return (
    <group ref={group}>
      <mesh castShadow>
        <boxGeometry args={[1.2, 0.6, 1.8]} />
        <meshStandardMaterial 
          color={color} 
          metalness={0.7} 
          roughness={0.2} 
          transparent 
          opacity={isGhost ? 0.3 : 1} 
        />
      </mesh>
      
      
      {[
        { x: -0.7, z: 0.8 }, { x: 0.7, z: 0.8 }, 
        { x: -0.7, z: -0.8 }, { x: 0.7, z: -0.8 }
      ].map((p, i) => (
        <mesh key={i} position={[p.x, -0.3, p.z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 12]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      ))}

      {!isGhost && <Sparkles count={20} scale={1.5} size={2} speed={0.4} opacity={0.1} color="#aaa" />}
      
      <Text position={[0, 1.8, 0]} fontSize={0.3} color="white">
        {label}
      </Text>
    </group>
  );
}

export default function App() {
  const [ghostPos, setGhostPos] = useState<[number, number, number]>([0, 0.3, 0]);
  const [actualPos, setActualPos] = useState<[number, number, number]>([0, 0.3, 0]);
  const [rotation, setRotation] = useState(0);
  const [isTransmitting, setIsTransmitting] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const step = 1.2;
      const key = e.key.toLowerCase();
      
      setGhostPos(prev => {
        let [x, y, z] = prev;
        let nextX = x;
        let nextZ = z;
        let newRot = rotation;

        if (key === 'w') { nextZ -= step; newRot = 0; }
        if (key === 's') { nextZ += step; newRot = Math.PI; }
        if (key === 'a') { nextX -= step; newRot = Math.PI / 2; }
        if (key === 'd') { nextX += step; newRot = -Math.PI / 2; }

        if (!['w','a','s','d'].includes(key)) return prev;

        // slår mot stenar
        const hit = STONES.some(stone => {
          const dist = Math.sqrt(Math.pow(nextX - stone.pos[0], 2) + Math.pow(nextZ - stone.pos[2], 2));
          return dist < (stone.size + 1.0);
        });

        if (hit) return prev;

        setRotation(newRot);
        const newPos: [number, number, number] = [nextX, y, nextZ];
        
        setIsTransmitting(true);
        setTimeout(() => {
          setActualPos(newPos);
          setIsTransmitting(false);
        }, 2600);

        return newPos;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [rotation]);

  return (
    <div style={{ width: '100vw', height: '100vh', background: '#000', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 30, left: 30, color: '#00ff00', zIndex: 10, fontFamily: 'monospace', pointerEvents: 'none' }}>
        <h1 style={{ margin: 0, fontSize: '1.2rem' }}>LUNAR_PILOT v6.0</h1>
        <p>STATUS: {isTransmitting ? '● UPLINK' : '○ READY'}</p>
        <p>LATENCY: 2.6s RT</p>
      </div>

      <Canvas shadows camera={{ position: [10, 10, 15], fov: 45 }}>
        <color attach="background" args={['#010101']} />
        <Stars count={8000} factor={4} fade />
        <directionalLight position={[10, 20, 10]} intensity={2.5} castShadow />
        <ambientLight intensity={0.05} />

        <Rover position={ghostPos} rotation={rotation} color="#00ff00" label="GHOST" isGhost />
        <Rover position={actualPos} rotation={rotation} color="#ffffff" label="ACTUAL" />

        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[100, 100]} />
            <meshStandardMaterial color="#1a1a1a" roughness={1} />
          </mesh>
          {STONES.map(stone => (
            <mesh key={stone.id} position={stone.pos} castShadow>
              <dodecahedronGeometry args={[stone.size, 0]} />
              <meshStandardMaterial color="#444" />
            </mesh>
          ))}
        </group>

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
}