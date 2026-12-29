import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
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

function ArenaWeather({ color, count = 26 }: { color: string; count?: number }) {
  const ref = useRef<THREE.Group>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 7.3) % 14) - 7,
        y: (i * 1.1) % 6,
        z: ((i * 3.7) % 8) - 5,
        speed: 0.4 + (i % 4) * 0.2,
      })),
    [count]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!ref.current) return;
    ref.current.children.forEach((child, i) => {
      const p = particles[i];
      child.position.set(
        p.x + Math.sin(t * 0.7 + i) * 0.35,
        ((p.y + t * p.speed) % 6.2) + 0.2,
        p.z
      );
    });
  });

  return (
    <group ref={ref}>
      {particles.map((_, i) => (
        <mesh key={i}>
          <octahedronGeometry args={[0.055, 0]} />
          <meshBasicMaterial color={color} transparent opacity={0.72} />
        </mesh>
      ))}
    </group>
  );
}

function ArenaTorch({ position }: { position: [number, number, number] }) {
  const flameRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (flameRef.current) {
      flameRef.current.scale.y = 0.9 + Math.sin(state.clock.elapsedTime * 11 + position[0]) * 0.22;
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.08, 0.14, 1.5, 6]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      <mesh ref={flameRef} position={[0, 1.68, 0]}>
        <coneGeometry args={[0.18, 0.46, 5]} />
        <meshStandardMaterial color="#f97316" emissive="#fb923c" emissiveIntensity={3} />
      </mesh>
      <pointLight position={[0, 1.8, 0]} color="#fb923c" intensity={1.8} distance={7} />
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
      <meshStandardMaterial color={event.color} emissive={event.color} emissiveIntensity={3.2} />
    </mesh>
  );
}

function HitBurst({ event }: { event: ProjectileEvent }) {
  const groupRef = useRef<THREE.Group>(null);
  const age = useRef(0);
  const dirs = useMemo(
    () =>
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return [Math.cos(a), Math.sin(a) * 0.7, (Math.sin(i * 3) * 0.5)] as [number, number, number];
      }),
    []
  );

  useFrame((_, delta) => {
    age.current += delta;
    if (!groupRef.current) return;
    const t = Math.max(0, age.current - 0.16);
    groupRef.current.visible = t > 0 && t < 0.55;
    if (!groupRef.current.visible) return;
    const spread = t * (event.isSpell ? 4.2 : 2.8);
    const scale = Math.max(0.01, 1 - t / 0.55);
    groupRef.current.children.forEach((child, idx) => {
      const d = dirs[idx];
      child.position.set(d[0] * spread, d[1] * spread, d[2] * spread);
      child.scale.setScalar(scale * (event.isCrit ? 1.3 : 1));
    });
  });

  return (
    <group ref={groupRef} position={[event.fromHero ? 2.4 : -2.4, 1.45, 0]} visible={false}>
      {dirs.map((_, i) => (
        <mesh key={i}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial color={event.color} emissive={event.color} emissiveIntensity={2.8} />
        </mesh>
      ))}
    </group>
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
    state.camera.position.set(Math.sin(t * 0.35) * 0.45 + sx, 3.0 + Math.cos(t * 0.28) * 0.1 + sy, 8.8);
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
          <mesh key={i} position={[x, 1.2, -3.8 - (i % 2) * 1.1]} rotation={[0.15, i * 0.8, 0.2 * (i % 2 ? -1 : 1)]}>
            <coneGeometry args={[0.55, 2.8 + (i % 2) * 1.0, 5]} />
            <meshStandardMaterial color="#7c3aed" emissive="#a855f7" emissiveIntensity={0.65} roughness={0.25} />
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
          <meshStandardMaterial color="#ea580c" emissive="#f97316" emissiveIntensity={1.6} />
        </mesh>
        {[-5, -2.5, 2.8, 5.1].map((x, i) => (
          <mesh key={i} position={[x, 1.1, -3.6]} castShadow>
            <dodecahedronGeometry args={[1.1 + (i % 2) * 0.35, 0]} />
            <meshStandardMaterial color="#271210" roughness={0.95} />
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
              <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, 2.1, 0.27]}>
              <boxGeometry args={[0.14, 3.2, 0.04]} />
              <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={2.2} />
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
          <mesh key={i} position={[x, 1.45, -3.9 - (i % 2) * 0.9]} rotation={[0.1, i * 0.5, (i % 2 ? -1 : 1) * 0.14]}>
            <coneGeometry args={[0.62, 3.2 + (i % 3) * 0.85, 5]} />
            <meshStandardMaterial color="#bae6fd" emissive="#38bdf8" emissiveIntensity={0.35} roughness={0.18} metalness={0.35} />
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
              <meshStandardMaterial color="#2e1065" metalness={0.65} roughness={0.28} />
            </mesh>
            <mesh position={[0, 5.3, 0]}>
              <octahedronGeometry args={[0.38, 0]} />
              <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={2.1} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }
  // Forest
  return (
    <group>
      {[-5.2, -3.2, 3.2, 5.2].map((x, i) => (
        <group key={i} position={[x, 0, -3.9 - (i % 2) * 0.8]} scale={0.95 + (i % 2) * 0.25}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.14, 0.2, 1, 6]} />
            <meshStandardMaterial color="#5c3a21" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.5, 0]}>
            <coneGeometry args={[0.9, 1.7, 6]} />
            <meshStandardMaterial color="#166534" roughness={0.85} />
          </mesh>
          <mesh position={[0, 2.35, 0]}>
            <coneGeometry args={[0.62, 1.3, 6]} />
            <meshStandardMaterial color="#15803d" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function BattleScene({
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
    <Canvas shadows camera={{ position: [0, 3.0, 8.8], fov: 46 }} className="h-full w-full">
      <color attach="background" args={[timeFrozen ? '#0c1e38' : biome.skyColor]} />
      <fog attach="fog" args={[timeFrozen ? '#102a4e' : biome.fogColor, 10, 26]} />

      <ambientLight intensity={0.5} color={timeFrozen ? '#93c5fd' : biome.ambientColor} />
      <hemisphereLight args={[biome.accentColor, '#090b12', 0.6]} />
      <directionalLight position={[5, 10, 7]} intensity={1.35} castShadow />
      <directionalLight position={[-6, 5, -4]} intensity={0.55} color={biome.accentColor} />

      <Stars radius={40} depth={25} count={700} factor={2.5} saturation={0.3} fade speed={0.4} />
      <CameraRig shakeKey={shakeKey} />

      {/* Arena Floor */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <cylinderGeometry args={[7.4, 7.2, 0.5, 24]} />
        <meshStandardMaterial color={biome.groundColor} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[3.9, 4.1, 40]} />
        <meshBasicMaterial
          color={timeFrozen ? '#38bdf8' : biome.accentColor}
          transparent
          opacity={0.42}
          side={THREE.DoubleSide}
        />
      </mesh>

      <BiomeProps biomeId={biomeId} />
      <ArenaWeather color={overdrive ? '#fbbf24' : bossEnraged ? '#f87171' : biome.accentColor} />
      <ArenaTorch position={[-4.2, 0, -2.4]} />
      <ArenaTorch position={[4.2, 0, -2.4]} />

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
}
