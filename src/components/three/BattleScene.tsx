import { memo, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';

const _battleDummy = new THREE.Object3D();
import { BIOMES } from '../../data/gameData';
import type { BiomeId, EnemyId, HeroClass } from '../../types/game';
import { HeroModel, type HeroAnimState } from './HeroModel';
import { MonsterModel, type MonsterAnimState } from './MonsterModel';

export interface ProjectileEvent {
  id: number;
  fromHero: boolean;
  color: string;
  isSpell?: boolean;
  isCrit?: boolean;
}

interface BattleSceneProps {
  biomeId: BiomeId;
  heroClass: HeroClass;
  weaponKey: string;
  auraKey: string;
  enemyId: EnemyId;
  heroAnim: HeroAnimState;
  monsterAnim: MonsterAnimState;
  projectile: ProjectileEvent | null;
  shakeKey: number;
  timeFrozen?: boolean;
  hasShield?: boolean;
  overdrive?: boolean;
  bossEnraged?: boolean;
}

function ArenaWeather({ color, count = 24 }: { color: string; count?: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 7.3) % 14) - 7,
        y: (i * 1.1) % 6,
        z: ((i * 3.7) % 8) - 5,
        speed: 0.35 + (i % 4) * 0.2,
      })),
    [count]
  );

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      _battleDummy.position.set(
        p.x + Math.sin(t * 0.7 + i) * 0.35,
        ((p.y + t * p.speed) % 6.2) + 0.2,
        p.z
      );
      _battleDummy.rotation.set(0, 0, 0);
      _battleDummy.scale.set(1, 1, 1);
      _battleDummy.updateMatrix();
      mesh.setMatrixAt(i, _battleDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, particles.length]} frustumCulled={false}>
      <octahedronGeometry args={[0.055, 0]} />
      <meshBasicMaterial color={color} transparent opacity={0.68} />
    </instancedMesh>
  );
}

function ArenaBrazier({ position }: { position: [number, number, number] }) {
  const flameRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (flameRef.current) {
      flameRef.current.scale.y = 0.9 + Math.sin(state.clock.elapsedTime * 11 + position[0]) * 0.22;
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.18, 1.44, 6]} />
        <meshStandardMaterial color="#2a2533" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 1.48, 0]}>
        <cylinderGeometry args={[0.3, 0.18, 0.22, 6]} />
        <meshStandardMaterial color="#3c3547" metalness={0.5} roughness={0.6} flatShading />
      </mesh>
      <mesh ref={flameRef} position={[0, 1.78, 0]}>
        <coneGeometry args={[0.2, 0.52, 5]} />
        <meshStandardMaterial
          color="#f09a3e"
          emissive="#d97724"
          emissiveIntensity={2.8}
          flatShading
        />
      </mesh>
    </group>
  );
}

function ProjectileBolt({ event }: { event: ProjectileEvent }) {
  const ref = useRef<THREE.Mesh>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    progress.current += delta * (event.isSpell ? 2.4 : 3.4);
    const p = Math.min(1, progress.current);
    if (!ref.current) return;
    const startX = event.fromHero ? -2.1 : 2.1;
    const endX = event.fromHero ? 2.2 : -2.2;
    ref.current.position.x = THREE.MathUtils.lerp(startX, endX, p);
    ref.current.position.y = 1.45 + Math.sin(p * Math.PI) * (event.isSpell ? 1.1 : 0.45);
    ref.current.rotation.z += delta * 12;
    ref.current.rotation.x += delta * 10;
    const s = event.isSpell ? 1.8 : event.isCrit ? 1.4 : 1.0;
    ref.current.scale.setScalar(p >= 1 ? 0.001 : s);
  });

  return (
    <mesh ref={ref} position={[event.fromHero ? -2.1 : 2.1, 1.45, 0]}>
      <octahedronGeometry args={[0.26, 0]} />
      <meshStandardMaterial color={event.color} emissive={event.color} emissiveIntensity={3.2} flatShading />
    </mesh>
  );
}

function HitBurst({ event }: { event: ProjectileEvent }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const age = useRef(0);
  const dirs = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return [Math.cos(a), Math.sin(a) * 0.7, Math.sin(i * 3) * 0.5] as [number, number, number];
      }),
    []
  );

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    age.current += delta;
    const t = Math.max(0, age.current - 0.16);
    const visible = t > 0 && t < 0.55;
    mesh.visible = visible;
    if (!visible) return;
    const spread = t * (event.isSpell ? 4.2 : 2.8);
    const scale = Math.max(0.01, 1 - t / 0.55) * (event.isCrit ? 1.3 : 1);
    for (let idx = 0; idx < dirs.length; idx++) {
      const d = dirs[idx];
      _battleDummy.position.set(d[0] * spread, d[1] * spread, d[2] * spread);
      _battleDummy.rotation.set(0, 0, 0);
      _battleDummy.scale.setScalar(scale);
      _battleDummy.updateMatrix();
      mesh.setMatrixAt(idx, _battleDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, dirs.length]}
      position={[event.fromHero ? 2.4 : -2.4, 1.45, 0]}
      visible={false}
      frustumCulled={false}
    >
      <octahedronGeometry args={[0.14, 0]} />
      <meshStandardMaterial color={event.color} emissive={event.color} emissiveIntensity={2.8} flatShading />
    </instancedMesh>
  );
}

function CameraRig({ shakeKey }: { shakeKey: number }) {
  const lastShake = useRef(0);
  const shakeAmt = useRef(0);

  useFrame((state, delta) => {
    if (shakeKey !== lastShake.current) {
      lastShake.current = shakeKey;
      shakeAmt.current = 0.22;
    }
    shakeAmt.current = Math.max(0, shakeAmt.current - delta * 0.9);
    const t = state.clock.elapsedTime;
    const sx = (Math.random() - 0.5) * shakeAmt.current;
    const sy = (Math.random() - 0.5) * shakeAmt.current;
    state.camera.position.set(
      Math.sin(t * 0.3) * 0.4 + sx,
      3.05 + Math.cos(t * 0.25) * 0.1 + sy,
      8.9
    );
    state.camera.lookAt(0, 1.25, 0);
  });
  return null;
}

function BiomeProps({ biomeId }: { biomeId: BiomeId }) {
  const accent = BIOMES[biomeId].accentColor;
  if (biomeId === 'cavern') {
    return (
      <group>
        {[-5.2, -3.5, 3.6, 5.4].map((x, i) => (
          <mesh
            key={i}
            position={[x, 1.2, -3.8 - (i % 2) * 1.1]}
            rotation={[0.15, i * 0.8, 0.2 * (i % 2 ? -1 : 1)]}
          >
            <coneGeometry args={[0.55, 2.8 + (i % 2) * 1.0, 5]} />
            <meshStandardMaterial color="#6843b5" emissive="#8b6fd6" emissiveIntensity={0.55} roughness={0.3} flatShading />
          </mesh>
        ))}
      </group>
    );
  }
  if (biomeId === 'volcano') {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -4.5]}>
          <planeGeometry args={[18, 4.5]} />
          <meshStandardMaterial color="#c2410c" emissive="#d97724" emissiveIntensity={1.3} />
        </mesh>
        {[-5, -2.5, 2.8, 5.1].map((x, i) => (
          <mesh key={i} position={[x, 1.1, -3.6]} castShadow>
            <dodecahedronGeometry args={[1.1 + (i % 2) * 0.35, 0]} />
            <meshStandardMaterial color="#271412" roughness={0.95} flatShading />
          </mesh>
        ))}
      </group>
    );
  }
  if (biomeId === 'code_sanctuary') {
    return (
      <group>
        {[-4.6, -2.2, 2.2, 4.6].map((x, i) => (
          <group key={i} position={[x, 0, -4.1]}>
            <mesh position={[0, 2.1, 0]}>
              <boxGeometry args={[0.72, 4.2, 0.52]} />
              <meshStandardMaterial color="#131a26" metalness={0.75} roughness={0.28} flatShading />
            </mesh>
            <mesh position={[0, 2.1, 0.27]}>
              <boxGeometry args={[0.14, 3.2, 0.04]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.9} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  if (biomeId === 'glacier') {
    return (
      <group>
        {[-5.4, -3.4, -1.5, 1.8, 3.6, 5.4].map((x, i) => (
          <mesh
            key={i}
            position={[x, 1.45, -3.9 - (i % 2) * 0.9]}
            rotation={[0.1, i * 0.5, (i % 2 ? -1 : 1) * 0.14]}
          >
            <coneGeometry args={[0.62, 3.2 + (i % 3) * 0.85, 5]} />
            <meshStandardMaterial color="#9ad6f5" emissive="#38bdf8" emissiveIntensity={0.28} roughness={0.22} metalness={0.3} flatShading />
          </mesh>
        ))}
      </group>
    );
  }
  if (biomeId === 'citadel') {
    return (
      <group>
        {[-5.0, -2.5, 2.5, 5.0].map((x, i) => (
          <group key={i} position={[x, 0, -4.4]}>
            <mesh position={[0, 2.6, 0]}>
              <cylinderGeometry args={[0.42, 0.55, 5.2, 6]} />
              <meshStandardMaterial color="#2a193d" metalness={0.6} roughness={0.35} flatShading />
            </mesh>
            <mesh position={[0, 5.3, 0]}>
              <octahedronGeometry args={[0.38, 0]} />
              <meshStandardMaterial color="#f0c869" emissive="#d9a441" emissiveIntensity={2.0} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  return (
    <group>
      {[-5.2, -3.2, 3.2, 5.2].map((x, i) => (
        <group key={i} position={[x, 0, -3.9 - (i % 2) * 0.8]} scale={0.95 + (i % 2) * 0.25}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 1, 5]} />
            <meshStandardMaterial color="#4a311e" roughness={0.95} flatShading />
          </mesh>
          <mesh position={[0, 1.5, 0]}>
            <coneGeometry args={[0.92, 1.7, 6]} />
            <meshStandardMaterial color="#1c4d35" roughness={0.88} flatShading />
          </mesh>
          <mesh position={[0, 2.35, 0]}>
            <coneGeometry args={[0.64, 1.3, 6]} />
            <meshStandardMaterial color="#235e40" roughness={0.85} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export const BattleScene = memo(function BattleScene({
  biomeId,
  heroClass,
  weaponKey,
  auraKey,
  enemyId,
  heroAnim,
  monsterAnim,
  projectile,
  shakeKey,
  timeFrozen = false,
  hasShield = false,
  overdrive = false,
  bossEnraged = false,
}: BattleSceneProps) {
  const biome = BIOMES[biomeId] || BIOMES.forest;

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
      camera={{ position: [0, 3.05, 8.9], fov: 44 }}
      className="h-full w-full"
    >
      <color attach="background" args={[timeFrozen ? '#101d33' : biome.skyColor]} />
      <fog attach="fog" args={[timeFrozen ? '#122440' : biome.fogColor, 10, 26]} />

      {/* 3-Point Dramatic Arena Lighting */}
      <ambientLight intensity={0.44} color={timeFrozen ? '#bfdbfe' : '#efe9dc'} />
      <hemisphereLight args={[overdrive ? '#f0c869' : biome.accentColor, '#0d0c10', 0.55]} />
      <directionalLight
        position={[5, 10, 7]}
        intensity={1.55}
        color="#ffe8bd"
        castShadow
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={1}
        shadow-camera-far={22}
      />
      <directionalLight position={[-6, 5, -4]} intensity={0.65} color={bossEnraged ? '#c9444c' : biome.accentColor} />

      <Stars radius={40} depth={25} count={360} factor={2.5} saturation={0.2} fade speed={0.25} />
      <CameraRig shakeKey={shakeKey} />

      {/* Sculpted Stone Arena Pedestal */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <cylinderGeometry args={[7.5, 7.2, 0.5, 16]} />
        <meshStandardMaterial color={biome.groundColor} roughness={0.94} flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[3.9, 4.12, 16]} />
        <meshBasicMaterial
          color={timeFrozen ? '#7cb8e8' : bossEnraged ? '#c9444c' : '#d9a441'}
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
        <ringGeometry args={[2.1, 2.2, 12]} />
        <meshBasicMaterial
          color={biome.accentColor}
          transparent
          opacity={0.25}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Low-poly edge boulders */}
      {[-5.6, -3.9, 4.1, 5.7].map((x, i) => (
        <mesh key={i} position={[x, 0.15, i % 2 === 0 ? 1.8 : -1.5]} scale={0.65 + (i % 2) * 0.25}>
          <dodecahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial color="#2a2633" roughness={0.95} flatShading />
        </mesh>
      ))}

      <BiomeProps biomeId={biomeId} />
      <ArenaWeather color={overdrive ? '#f0c869' : bossEnraged ? '#e06c75' : biome.accentColor} />
      <ArenaBrazier position={[-4.2, 0, -2.35]} />
      <ArenaBrazier position={[4.2, 0, -2.35]} />

      <HeroModel
        heroClass={heroClass}
        weaponKey={weaponKey}
        auraKey={auraKey}
        animState={heroAnim}
        position={[-2.6, 0, 0.25]}
        rotationY={Math.PI * 0.46}
        scale={1.12}
        hasShield={hasShield}
        overdrive={overdrive}
      />

      <MonsterModel
        enemyId={enemyId}
        animState={monsterAnim}
        position={[2.6, 0, 0.25]}
        rotationY={-Math.PI * 0.46}
        enraged={bossEnraged}
      />

      {projectile && (
        <>
          <ProjectileBolt key={`b-${projectile.id}`} event={projectile} />
          <HitBurst key={`h-${projectile.id}`} event={projectile} />
        </>
      )}
    </Canvas>
  );
});
