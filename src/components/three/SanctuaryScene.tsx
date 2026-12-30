import { memo, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';

const _dummy = new THREE.Object3D();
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
    if (ringRef.current) ringRef.current.rotation.z = t * 1.4;
    if (beaconRef.current) {
      beaconRef.current.position.y = 2.7 + Math.sin(t * 3.0) * 0.14;
      beaconRef.current.rotation.y = t * 1.6;
    }
  });
  return (
    <group
      position={[2.75, 0, 2.15]}
      rotation={[0, -0.78, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, 0.1, 0]} receiveShadow>
        <boxGeometry args={[2.3, 0.2, 1.0]} />
        <meshStandardMaterial color="#2a2433" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[-0.78, 1.05, 0]} castShadow>
        <boxGeometry args={[0.34, 2.0, 0.38]} />
        <meshStandardMaterial color="#241e33" roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0.78, 1.05, 0]} castShadow>
        <boxGeometry args={[0.34, 2.0, 0.38]} />
        <meshStandardMaterial color="#241e33" roughness={0.75} flatShading />
      </mesh>
      <mesh position={[0, 2.08, 0]} castShadow>
        <boxGeometry args={[2.0, 0.34, 0.46]} />
        <meshStandardMaterial color="#3b2f4d" roughness={0.6} flatShading />
      </mesh>
      <mesh ref={ringRef} position={[0, 1.08, 0]}>
        <torusGeometry args={[0.62, 0.08, 6, 18]} />
        <meshStandardMaterial
          color="#b197fc"
          emissive="#8b6fd6"
          emissiveIntensity={2.4}
          flatShading
        />
      </mesh>
      <mesh position={[0, 1.08, 0]}>
        <circleGeometry args={[0.56, 16]} />
        <meshBasicMaterial color="#352059" transparent opacity={0.72} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={beaconRef} position={[0, 2.7, 0]}>
        <octahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial
          color="#f0c869"
          emissive="#d9a441"
          emissiveIntensity={2.6}
          flatShading
        />
      </mesh>
      <pointLight position={[0, 1.15, 0.45]} color="#a78bfa" intensity={2.0} distance={6.5} />
    </group>
  );
}

function LanternPost({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.065, 1.3, 5]} />
        <meshStandardMaterial color="#3b2e22" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, 1.32, 0]}>
        <boxGeometry args={[0.22, 0.24, 0.22]} />
        <meshStandardMaterial
          color="#f0c869"
          emissive="#d9a441"
          emissiveIntensity={2.2}
          flatShading
        />
      </mesh>
      <mesh position={[0, 1.48, 0]}>
        <coneGeometry args={[0.2, 0.14, 4]} />
        <meshStandardMaterial color="#1f1b24" roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

function GuildBanner({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  const clothRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (clothRef.current) {
      clothRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 2.4 + position[0]) * 0.08;
    }
  });
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.06, 2.2, 5]} />
        <meshStandardMaterial color="#4a3b2c" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 2.2, 0]}>
        <octahedronGeometry args={[0.1, 0]} />
        <meshStandardMaterial color="#d9a441" metalness={0.7} roughness={0.25} flatShading />
      </mesh>
      <mesh ref={clothRef} position={[0.32, 1.72, 0]} castShadow>
        <boxGeometry args={[0.58, 0.82, 0.04]} />
        <meshStandardMaterial color="#8e2c35" roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

function SteppingStones({ accent }: { accent: string }) {
  const stonesRef = useRef<THREE.InstancedMesh>(null);
  const paths: [number, number, number][] = useMemo(
    () => [
      // To Forge
      [-1.5, 0.03, -0.8],
      [-2.1, 0.03, -1.2],
      [-2.7, 0.03, -1.5],
      // To Library
      [1.5, 0.03, -0.8],
      [2.1, 0.03, -1.15],
      [2.7, 0.03, -1.45],
      // To Tower
      [0, 0.03, -1.7],
      [0.12, 0.03, -2.4],
      [-0.08, 0.03, -3.1],
      // To Portal
      [1.3, 0.03, 1.05],
      [1.9, 0.03, 1.55],
    ],
    []
  );

  useEffect(() => {
    const mesh = stonesRef.current;
    if (!mesh) return;
    paths.forEach((pos, i) => {
      const s = 1 + (i % 2) * 0.16;
      _dummy.position.set(pos[0], pos[1], pos[2]);
      _dummy.rotation.set(0, i * 0.6, 0);
      _dummy.scale.set(s, 1, s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [paths]);

  return (
    <group>
      <instancedMesh ref={stonesRef} args={[undefined, undefined, paths.length]} receiveShadow>
        <cylinderGeometry args={[0.32, 0.36, 0.07, 6]} />
        <meshStandardMaterial color="#423d4d" roughness={0.92} flatShading />
      </instancedMesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[1.25, 1.38, 8]} />
        <meshBasicMaterial color={accent} transparent opacity={0.42} side={THREE.DoubleSide} />
      </mesh>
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
      lightRef.current.intensity = 3.5 + Math.sin(t * 12) * 0.7;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.62, 0.1, Math.sin(a) * 0.62]} castShadow>
            <dodecahedronGeometry args={[0.18, 0]} />
            <meshStandardMaterial color="#4e4857" roughness={0.92} flatShading />
          </mesh>
        );
      })}
      <mesh position={[0, 0.12, 0]} rotation={[0, 0.4, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.09, 0.9, 5]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[0, -0.7, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.09, 0.9, 5]} />
        <meshStandardMaterial color="#451a03" roughness={0.95} flatShading />
      </mesh>
      <mesh ref={flame1} position={[0, 0.52, 0]}>
        <coneGeometry args={[0.3, 0.85, 5]} />
        <meshStandardMaterial
          color="#d97724"
          emissive="#f59e0b"
          emissiveIntensity={2.3}
          flatShading
        />
      </mesh>
      <mesh ref={flame2} position={[0, 0.42, 0]}>
        <coneGeometry args={[0.18, 0.58, 5]} />
        <meshStandardMaterial
          color="#fde68a"
          emissive="#f0c869"
          emissiveIntensity={3.0}
          flatShading
        />
      </mesh>
      <pointLight ref={lightRef} position={[0, 1.1, 0]} color="#f5a642" intensity={3.5} distance={11} />
    </group>
  );
}

function Fireflies({ color }: { color: string }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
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
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < flies.length; i++) {
      const f = flies[i];
      _dummy.position.set(
        Math.cos(f.angle + t * f.speed * 0.22) * f.radius,
        f.height + Math.sin(t * 1.8 + i) * 0.3,
        Math.sin(f.angle + t * f.speed * 0.22) * f.radius
      );
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, flies.length]} frustumCulled={false}>
      <octahedronGeometry args={[0.055, 0]} />
      <meshBasicMaterial color={color} />
    </instancedMesh>
  );
}

function PineTree({
  position,
  scale = 1,
  tint = '#1c4d35',
}: {
  position: [number, number, number];
  scale?: number;
  tint?: string;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.22, 0.9, 5]} />
        <meshStandardMaterial color="#4a311e" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0, 1.32, 0]} castShadow>
        <coneGeometry args={[0.88, 1.45, 6]} />
        <meshStandardMaterial color={tint} roughness={0.88} flatShading />
      </mesh>
      <mesh position={[0, 2.02, 0]} castShadow>
        <coneGeometry args={[0.64, 1.18, 6]} />
        <meshStandardMaterial color={tint} roughness={0.85} flatShading />
      </mesh>
    </group>
  );
}

function RimBoulder({
  position,
  scale = 1,
  color = '#2b2633',
}: {
  position: [number, number, number];
  scale?: number;
  color?: string;
}) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.55, 0]} />
      <meshStandardMaterial color={color} roughness={0.95} flatShading />
    </mesh>
  );
}

function ForgeBuilding({ level, onClick }: { level: number; onClick?: () => void }) {
  const s = 0.85 + level * 0.08;
  return (
    <group
      position={[-3.45, 0, -2.0]}
      rotation={[0, 0.65, 0]}
      scale={s}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, 0.15, 0]} receiveShadow>
        <boxGeometry args={[2.15, 0.3, 1.85]} />
        <meshStandardMaterial color="#383340" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[-0.45, 0.85, -0.25]} castShadow>
        <boxGeometry args={[0.98, 1.25, 0.98]} />
        <meshStandardMaterial color="#4a4452" roughness={0.88} flatShading />
      </mesh>
      <mesh position={[-0.45, 0.62, 0.24]}>
        <boxGeometry args={[0.5, 0.42, 0.08]} />
        <meshStandardMaterial
          color="#f09a3e"
          emissive="#d97724"
          emissiveIntensity={1.6 + level * 0.3}
          flatShading
        />
      </mesh>
      <mesh position={[-0.45, 1.7 + level * 0.1, -0.35]} castShadow>
        <boxGeometry args={[0.45, 0.7 + level * 0.2, 0.45]} />
        <meshStandardMaterial color="#242029" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[0.55, 0.48, 0.25]} castShadow>
        <boxGeometry args={[0.52, 0.34, 0.32]} />
        <meshStandardMaterial color="#1a171f" metalness={0.8} roughness={0.28} flatShading />
      </mesh>
    </group>
  );
}

function LibraryBuilding({ level, onClick }: { level: number; onClick?: () => void }) {
  const tomeRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (tomeRef.current) {
      tomeRef.current.rotation.y = state.clock.elapsedTime * 1.05;
      tomeRef.current.position.y = 2.0 + level * 0.15 + Math.sin(state.clock.elapsedTime * 2.4) * 0.1;
    }
  });
  const s = 0.85 + level * 0.08;
  return (
    <group
      position={[3.45, 0, -1.9]}
      rotation={[0, -0.65, 0]}
      scale={s}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <cylinderGeometry args={[1.15, 1.28, 0.28, 6]} />
        <meshStandardMaterial color="#2e2740" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 0.85 + level * 0.06, 0]} castShadow>
        <cylinderGeometry args={[0.88, 0.95, 1.2 + level * 0.14, 6]} />
        <meshStandardMaterial color="#3c3159" roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0, 1.7 + level * 0.12, 0]} castShadow>
        <coneGeometry args={[1.14, 0.92, 6]} />
        <meshStandardMaterial color="#201a30" roughness={0.7} flatShading />
      </mesh>
      <mesh ref={tomeRef} position={[0, 2.1, 0]}>
        <octahedronGeometry args={[0.24, 0]} />
        <meshStandardMaterial
          color="#b197fc"
          emissive="#8b6fd6"
          emissiveIntensity={2.0 + level * 0.25}
          flatShading
        />
      </mesh>
    </group>
  );
}

function TowerBuilding({ level, onClick }: { level: number; onClick?: () => void }) {
  const crystalRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (crystalRef.current) {
      crystalRef.current.rotation.y = state.clock.elapsedTime * 1.5;
      crystalRef.current.position.y =
        2.4 + level * 0.22 + Math.sin(state.clock.elapsedTime * 2.8) * 0.12;
    }
  });
  const height = 1.6 + level * 0.24;
  return (
    <group
      position={[0, 0, -4.1]}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.58, 0.8, height, 6]} />
        <meshStandardMaterial color="#262230" roughness={0.7} metalness={0.28} flatShading />
      </mesh>
      <mesh position={[0, height + 0.16, 0]}>
        <torusGeometry args={[0.72, 0.08, 5, 12]} />
        <meshStandardMaterial
          color="#d9a441"
          emissive="#d9a441"
          emissiveIntensity={1.2}
          metalness={0.75}
          roughness={0.25}
          flatShading
        />
      </mesh>
      <mesh ref={crystalRef} position={[0, height + 0.9, 0]}>
        <octahedronGeometry args={[0.38, 0]} />
        <meshStandardMaterial
          color="#f0c869"
          emissive="#d9a441"
          emissiveIntensity={2.1 + level * 0.2}
          flatShading
        />
      </mesh>
    </group>
  );
}

export const SanctuaryScene = memo(function SanctuaryScene({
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
      ? '#6e2c14'
      : biomeTheme === 'cavern'
      ? '#44246e'
      : biomeTheme === 'code_sanctuary'
      ? '#16556b'
      : biomeTheme === 'glacier'
      ? '#1d5678'
      : biomeTheme === 'citadel'
      ? '#53216e'
      : '#1c4d35';

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.08,
      }}
      camera={{ position: [0, 4.9, 9.6], fov: 42 }}
      className="h-full w-full"
    >
      <color attach="background" args={[biomeTheme === 'forest' ? '#111018' : biome.skyColor]} />
      <fog attach="fog" args={[biomeTheme === 'forest' ? '#15131f' : biome.fogColor, 14, 34]} />

      {/* 3-Point Cinema Lighting */}
      <ambientLight intensity={0.42} color="#efe9dc" />
      <hemisphereLight args={['#f0c869', '#0d0c10', 0.55]} />
      <directionalLight
        position={[7, 12, 8]}
        intensity={1.5}
        color="#ffe8bd"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={26}
      />
      <directionalLight position={[-7, 6, -6]} intensity={0.65} color={biome.accentColor} />

      <Stars radius={48} depth={30} count={420} factor={2.8} saturation={0.2} fade speed={0.25} />

      {/* Sculpted Floating Island Diorama */}
      <group position={[0, -0.35, 0]}>
        {/* Faceted ground cap */}
        <mesh position={[0, -0.35, 0]} receiveShadow>
          <cylinderGeometry args={[7.0, 6.45, 0.7, 14]} />
          <meshStandardMaterial
            color={biomeTheme === 'forest' ? '#243a31' : biome.groundColor}
            roughness={0.94}
            flatShading
          />
        </mesh>
        {/* Sculpted cliff underside */}
        <mesh position={[0, -1.75, 0]}>
          <coneGeometry args={[6.4, 2.35, 9]} />
          <meshStandardMaterial color="#1d1924" roughness={0.98} flatShading />
        </mesh>

        <SteppingStones accent="#d9a441" />
        <Campfire />

        <HeroModel
          heroClass={heroClass}
          weaponKey={weaponKey}
          auraKey={auraKey}
          position={[-1.4, 0, 1.4]}
          rotationY={0.85}
          scale={1.08}
        />

        <ForgeBuilding level={forgeLevel} onClick={() => onSelectBuilding?.('forge')} />
        <LibraryBuilding level={libraryLevel} onClick={() => onSelectBuilding?.('library')} />
        <TowerBuilding level={towerLevel} onClick={() => onSelectBuilding?.('tower')} />
        <WorldBossPortal onClick={onOpenWorldBoss} />

        <LanternPost position={[-1.95, 0, 2.55]} />
        <LanternPost position={[1.35, 0, 2.95]} />
        <GuildBanner position={[-2.2, 0, -0.25]} rotationY={0.35} />
        <GuildBanner position={[2.25, 0, -0.1]} rotationY={-0.45} />

        {/* Trees & Outer Rim Rocks */}
        <PineTree position={[-5.1, 0, -0.2]} scale={0.95} tint={treeTint} />
        <PineTree position={[-4.8, 0, 2.3]} scale={0.78} tint={treeTint} />
        <PineTree position={[5.0, 0, 0.2]} scale={1.05} tint={treeTint} />
        <PineTree position={[4.5, 0, 2.5]} scale={0.75} tint={treeTint} />
        <PineTree position={[-2.2, 0, -4.6]} scale={0.85} tint={treeTint} />
        <PineTree position={[2.2, 0, -4.7]} scale={0.9} tint={treeTint} />

        <RimBoulder position={[-5.7, 0.1, 1.3]} scale={0.85} />
        <RimBoulder position={[5.6, 0.08, -1.2]} scale={0.95} />
        <RimBoulder position={[-3.9, 0.08, 3.6]} scale={0.65} />
        <RimBoulder position={[3.8, 0.08, 3.4]} scale={0.7} />

        <ContactShadows position={[0, 0.015, 0]} frames={1} resolution={256} opacity={0.42} scale={14} blur={2.2} far={4} />
        <Fireflies color="#f0c869" />
      </group>

      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        minDistance={6.8}
        maxDistance={15}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.28}
        autoRotate
        autoRotateSpeed={0.28}
      />
    </Canvas>
  );
});
