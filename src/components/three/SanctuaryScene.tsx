import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { BIOMES } from '../../data/gameData';
import type { BiomeId, BuildingId, HeroClass, Lang } from '../../types/game';
import { HeroModel } from './HeroModel';

interface SanctuarySceneProps {
  heroClass: HeroClass;
  weaponKey: string;
  auraKey: string;
  biomeTheme: BiomeId;
  forgeLevel: number;
  libraryLevel: number;
  towerLevel: number;
  lang?: Lang;
  onSelectBuilding?: (id: BuildingId) => void;
  onOpenWorldBoss?: () => void;
}

function WorldBossPortal({ onClick }: { onClick?: () => void }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const beaconRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.rotation.z = t * 1.4;
    }
    if (beaconRef.current) {
      beaconRef.current.position.y = 2.65 + Math.sin(t * 3.2) * 0.14;
      beaconRef.current.rotation.y = t * 1.8;
    }
  });
  return (
    <group
      position={[2.6, 0, 2.25]}
      rotation={[0, -0.75, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {/* Stone Arch Pillars */}
      <mesh position={[-0.78, 1.0, 0]} castShadow>
        <boxGeometry args={[0.32, 2.0, 0.36]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0.78, 1.0, 0]} castShadow>
        <boxGeometry args={[0.32, 2.0, 0.36]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.05, 0]} castShadow>
        <boxGeometry args={[1.95, 0.32, 0.42]} />
        <meshStandardMaterial color="#312e81" roughness={0.5} metalness={0.5} />
      </mesh>
      {/* Rotating Vortex */}
      <mesh ref={ringRef} position={[0, 1.05, 0]}>
        <torusGeometry args={[0.62, 0.08, 6, 20]} />
        <meshStandardMaterial color="#f472b6" emissive="#e879f9" emissiveIntensity={2.5} />
      </mesh>
      <mesh position={[0, 1.05, 0]}>
        <circleGeometry args={[0.56, 20]} />
        <meshBasicMaterial color="#4c1d95" transparent opacity={0.65} side={THREE.DoubleSide} />
      </mesh>
      {/* Floating Crown Beacon (zero DOM portal) */}
      <mesh ref={beaconRef} position={[0, 2.65, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial color="#f472b6" emissive="#f472b6" emissiveIntensity={2.8} />
      </mesh>
      <pointLight position={[0, 1.1, 0.4]} color="#e879f9" intensity={2.0} distance={6} />
    </group>
  );
}

function Campfire() {
  const flame1 = useRef<THREE.Mesh>(null);
  const flame2 = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (flame1.current) {
      flame1.current.scale.set(
        1 + Math.sin(t * 9) * 0.08,
        1 + Math.sin(t * 13) * 0.16,
        1 + Math.cos(t * 8) * 0.08
      );
      flame1.current.rotation.y = t * 1.4;
    }
    if (flame2.current) {
      flame2.current.scale.set(
        0.9 + Math.cos(t * 11) * 0.12,
        1 + Math.cos(t * 15) * 0.2,
        0.9 + Math.sin(t * 10) * 0.12
      );
    }
    if (lightRef.current) {
      lightRef.current.intensity = 3.2 + Math.sin(t * 12) * 0.65;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {/* Stone Ring */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62]} castShadow>
            <dodecahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#475569" roughness={0.9} />
          </mesh>
        );
      })}
      {/* Logs */}
      <mesh position={[0, 0.12, 0]} rotation={[0, 0.4, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.09, 0.9, 6]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[0, -0.7, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.09, 0.9, 6]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} />
      </mesh>
      {/* Flames */}
      <mesh ref={flame1} position={[0, 0.52, 0]}>
        <coneGeometry args={[0.32, 0.85, 6]} />
        <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={2.6} />
      </mesh>
      <mesh ref={flame2} position={[0, 0.42, 0]}>
        <coneGeometry args={[0.19, 0.6, 5]} />
        <meshStandardMaterial color="#fde047" emissive="#fde047" emissiveIntensity={3.2} />
      </mesh>
      <pointLight ref={lightRef} position={[0, 1.1, 0]} color="#fb923c" intensity={3.2} distance={10} />
    </group>
  );
}

function Fireflies({ color }: { color: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const flies = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        angle: (i / 24) * Math.PI * 2,
        radius: 2.2 + (i % 5) * 1.1,
        height: 0.6 + (i % 4) * 0.75,
        speed: 0.35 + (i % 3) * 0.15,
      })),
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!groupRef.current) return;
    groupRef.current.children.forEach((child, i) => {
      const f = flies[i];
      child.position.set(
        Math.cos(f.angle + t * f.speed * 0.25) * f.radius,
        f.height + Math.sin(t * 2 + i) * 0.32,
        Math.sin(f.angle + t * f.speed * 0.25) * f.radius
      );
    });
  });

  return (
    <group ref={groupRef}>
      {flies.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.055, 6, 6]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
    </group>
  );
}

function PineTree({ position, scale = 1, tint = '#15803d' }: { position: [number, number, number]; scale?: number; tint?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 0.9, 6]} />
        <meshStandardMaterial color="#5c3a21" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.35, 0]} castShadow>
        <coneGeometry args={[0.85, 1.4, 6]} />
        <meshStandardMaterial color={tint} roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.05, 0]} castShadow>
        <coneGeometry args={[0.62, 1.15, 6]} />
        <meshStandardMaterial color={tint} roughness={0.8} />
      </mesh>
    </group>
  );
}

function ForgeBuilding({ level, onClick }: { level: number; onClick?: () => void }) {
  const s = 0.85 + level * 0.1;
  return (
    <group
      position={[-3.4, 0, -2.0]}
      rotation={[0, 0.65, 0]}
      scale={s}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      {/* Stone Base */}
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[2.1, 0.3, 1.8]} />
        <meshStandardMaterial color="#334155" roughness={0.9} />
      </mesh>
      {/* Furnace */}
      <mesh position={[-0.45, 0.85, -0.25]} castShadow>
        <boxGeometry args={[0.95, 1.25, 0.95]} />
        <meshStandardMaterial color="#475569" roughness={0.85} />
      </mesh>
      {/* Molten Opening */}
      <mesh position={[-0.45, 0.62, 0.24]}>
        <boxGeometry args={[0.5, 0.42, 0.08]} />
        <meshStandardMaterial
          color="#fb923c"
          emissive="#f97316"
          emissiveIntensity={1.6 + level * 0.4}
        />
      </mesh>
      {/* Chimney */}
      <mesh position={[-0.45, 1.7 + level * 0.12, -0.35]} castShadow>
        <boxGeometry args={[0.45, 0.7 + level * 0.24, 0.45]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} />
      </mesh>
      {/* Anvil */}
      <mesh position={[0.55, 0.48, 0.25]} castShadow>
        <boxGeometry args={[0.52, 0.34, 0.32]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.25} />
      </mesh>
      <pointLight position={[-0.2, 0.9, 0.6]} color="#f97316" intensity={1.2 + level * 0.35} distance={5} />
    </group>
  );
}

function LibraryBuilding({ level, onClick }: { level: number; onClick?: () => void }) {
  const tomeRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (tomeRef.current) {
      tomeRef.current.rotation.y = state.clock.elapsedTime * 1.1;
      tomeRef.current.position.y = 2.0 + level * 0.18 + Math.sin(state.clock.elapsedTime * 2.5) * 0.1;
    }
  });
  const s = 0.85 + level * 0.1;
  return (
    <group
      position={[3.4, 0, -1.9]}
      rotation={[0, -0.65, 0]}
      scale={s}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <cylinderGeometry args={[1.15, 1.25, 0.28, 6]} />
        <meshStandardMaterial color="#312e81" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.85 + level * 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.88, 0.95, 1.2 + level * 0.16, 6]} />
        <meshStandardMaterial color="#4338ca" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.7 + level * 0.14, 0]} castShadow>
        <coneGeometry args={[1.12, 0.9, 6]} />
        <meshStandardMaterial color="#1e1b4b" roughness={0.6} />
      </mesh>
      <mesh ref={tomeRef} position={[0, 2.1, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#c084fc"
          emissive="#a855f7"
          emissiveIntensity={2 + level * 0.3}
        />
      </mesh>
      <pointLight position={[0, 2.1, 0]} color="#a855f7" intensity={1.2 + level * 0.3} distance={5} />
    </group>
  );
}

function TowerBuilding({ level, onClick }: { level: number; onClick?: () => void }) {
  const crystalRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (crystalRef.current) {
      crystalRef.current.rotation.y = state.clock.elapsedTime * 1.6;
      crystalRef.current.position.y = 2.6 + level * 0.22 + Math.sin(state.clock.elapsedTime * 3) * 0.12;
    }
  });
  const height = 1.6 + level * 0.3;
  return (
    <group
      position={[0, 0, -4.1]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.58, 0.78, height, 7]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, height + 0.15, 0]}>
        <torusGeometry args={[0.72, 0.08, 6, 12]} />
        <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.6} />
      </mesh>
      <mesh ref={crystalRef} position={[0, height + 0.95, 0]}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#22d3ee"
          emissiveIntensity={2.3 + level * 0.25}
        />
      </mesh>
      <pointLight position={[0, height + 0.95, 0]} color="#22d3ee" intensity={1.5 + level * 0.35} distance={7} />
    </group>
  );
}

export function SanctuaryScene({
  heroClass,
  weaponKey,
  auraKey,
  biomeTheme,
  forgeLevel,
  libraryLevel,
  towerLevel,
  onSelectBuilding,
  onOpenWorldBoss,
}: SanctuarySceneProps) {
  const biome = BIOMES[biomeTheme] || BIOMES.forest;
  const treeTint =
    biomeTheme === 'volcano'
      ? '#7c2d12'
      : biomeTheme === 'cavern'
      ? '#4c1d95'
      : biomeTheme === 'code_sanctuary'
      ? '#0e7490'
      : biomeTheme === 'glacier'
      ? '#0369a1'
      : biomeTheme === 'citadel'
      ? '#6b21a8'
      : '#166534';

  return (
    <Canvas shadows camera={{ position: [0, 4.8, 9.2], fov: 44 }} className="h-full w-full">
      <color attach="background" args={[biome.skyColor]} />
      <fog attach="fog" args={[biome.fogColor, 14, 34]} />

      <ambientLight intensity={0.45} color={biome.ambientColor} />
      <hemisphereLight args={[biome.accentColor, '#090b12', 0.65]} />
      <directionalLight
        position={[7, 12, 8]}
        intensity={1.35}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-6, 6, -6]} intensity={0.45} color={biome.accentColor} />

      <Stars radius={45} depth={30} count={900} factor={3} saturation={0.3} fade speed={0.5} />

      {/* Floating Island Diorama */}
      <group position={[0, -0.35, 0]}>
        <mesh position={[0, -0.35, 0]} receiveShadow>
          <cylinderGeometry args={[6.8, 6.4, 0.7, 18]} />
          <meshStandardMaterial color={biome.groundColor} roughness={0.92} />
        </mesh>
        <mesh position={[0, -1.65, 0]}>
          <coneGeometry args={[6.3, 2.2, 12]} />
          <meshStandardMaterial color="#1f2937" roughness={0.98} />
        </mesh>

        {/* Central Runic Circle */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
          <ringGeometry args={[1.4, 1.56, 32]} />
          <meshBasicMaterial color={biome.accentColor} transparent opacity={0.4} side={THREE.DoubleSide} />
        </mesh>

        <Campfire />

        <HeroModel
          heroClass={heroClass}
          weaponKey={weaponKey}
          auraKey={auraKey}
          position={[-1.4, 0, 1.35]}
          rotationY={0.85}
          scale={1.08}
        />

        <ForgeBuilding level={forgeLevel} onClick={() => onSelectBuilding?.('forge')} />
        <LibraryBuilding level={libraryLevel} onClick={() => onSelectBuilding?.('library')} />
        <TowerBuilding level={towerLevel} onClick={() => onSelectBuilding?.('tower')} />
        <WorldBossPortal onClick={onOpenWorldBoss} />

        {/* Decorative Stylized Pines */}
        <PineTree position={[-5.1, 0, -0.2]} scale={0.95} tint={treeTint} />
        <PineTree position={[-4.8, 0, 2.3]} scale={0.78} tint={treeTint} />
        <PineTree position={[5.0, 0, 0.2]} scale={1.05} tint={treeTint} />
        <PineTree position={[4.5, 0, 2.5]} scale={0.75} tint={treeTint} />
        <PineTree position={[-2.2, 0, -4.6]} scale={0.85} tint={treeTint} />
        <PineTree position={[2.2, 0, -4.7]} scale={0.9} tint={treeTint} />

        <Fireflies color={biome.accentColor} />
      </group>

      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={6.5}
        maxDistance={15}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.25}
        autoRotate
        autoRotateSpeed={0.35}
      />
    </Canvas>
  );
}
