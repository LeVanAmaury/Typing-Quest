import { memo, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { BIOMES, ENEMIES } from '../../data/gameData';
import type { CoopPlayerState, EnemyId } from '../../types/game';
import { HeroModel, type HeroAnimState } from './HeroModel';
import { MonsterModel, type MonsterAnimState } from './MonsterModel';

const _coopDummy = new THREE.Object3D();

export interface CoopProjectileEvent {
  id: number;
  fromSlot: number; // 0..3 for hero slots, -1 for boss attack
  color: string;
  isSpell?: boolean;
  isCrit?: boolean;
}

const HERO_SLOTS: [number, number, number][] = [
  [-2.35, 0, -0.55],
  [-2.65, 0, 1.05],
  [-3.85, 0, -1.25],
  [-4.0, 0, 0.35],
];

interface CoopArenaSceneProps {
  bossId: EnemyId;
  players: CoopPlayerState[];
  heroAnims: Record<string, HeroAnimState>;
  bossAnim: MonsterAnimState;
  bossEnraged: boolean;
  projectiles: CoopProjectileEvent[];
  shakeKey: number;
  teamFreeze?: boolean;
  teamFury?: boolean;
}

function ArenaWeather({ color, count = 22 }: { color: string; count?: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 7.3) % 16) - 8,
        y: (i * 1.1) % 6,
        z: ((i * 3.7) % 9) - 5.5,
        speed: 0.35 + (i % 4) * 0.18,
      })),
    [count]
  );

  useFrame((state) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      _coopDummy.position.set(
        p.x + Math.sin(t * 0.7 + i) * 0.35,
        ((p.y + t * p.speed) % 6.2) + 0.2,
        p.z
      );
      _coopDummy.rotation.set(0, 0, 0);
      _coopDummy.scale.set(1, 1, 1);
      _coopDummy.updateMatrix();
      mesh.setMatrixAt(i, _coopDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, particles.length]} frustumCulled={false}>
      <octahedronGeometry args={[0.055, 0]} />
      <meshBasicMaterial color={color} transparent opacity={0.62} />
    </instancedMesh>
  );
}

function SquadProjectile({ event }: { event: CoopProjectileEvent }) {
  const ref = useRef<THREE.Mesh>(null);
  const progress = useRef(0);
  const slotPos = HERO_SLOTS[event.fromSlot] ?? HERO_SLOTS[0];
  const fromHero = event.fromSlot >= 0;

  useFrame((_, delta) => {
    progress.current += delta * (event.isSpell ? 2.5 : 3.2);
    const p = Math.min(1, progress.current);
    if (!ref.current) return;
    const sx = fromHero ? slotPos[0] + 0.5 : 2.5;
    const sz = fromHero ? slotPos[2] : 0.1;
    const ex = fromHero ? 2.8 : -2.6;
    const ez = fromHero ? 0.1 : 0.2;
    ref.current.position.x = THREE.MathUtils.lerp(sx, ex, p);
    ref.current.position.z = THREE.MathUtils.lerp(sz, ez, p);
    ref.current.position.y = 1.45 + Math.sin(p * Math.PI) * (event.isSpell ? 1.2 : 0.45);
    ref.current.rotation.z += delta * 11;
    ref.current.rotation.x += delta * 9;
    const s = event.isSpell ? 1.75 : event.isCrit ? 1.35 : 1.0;
    ref.current.scale.setScalar(p >= 1 ? 0.001 : s);
  });

  return (
    <mesh ref={ref} position={[fromHero ? slotPos[0] + 0.5 : 2.5, 1.45, fromHero ? slotPos[2] : 0.1]}>
      <octahedronGeometry args={[0.24, 0]} />
      <meshStandardMaterial color={event.color} emissive={event.color} emissiveIntensity={3.0} flatShading />
    </mesh>
  );
}

function RaidCameraRig({ shakeKey }: { shakeKey: number }) {
  const lastShake = useRef(0);
  const shakeAmt = useRef(0);

  useFrame((state, delta) => {
    if (shakeKey !== lastShake.current) {
      lastShake.current = shakeKey;
      shakeAmt.current = 0.24;
    }
    shakeAmt.current = Math.max(0, shakeAmt.current - delta * 0.9);
    const t = state.clock.elapsedTime;
    const sx = (Math.random() - 0.5) * shakeAmt.current;
    const sy = (Math.random() - 0.5) * shakeAmt.current;
    state.camera.position.set(
      Math.sin(t * 0.24) * 0.35 + sx,
      3.6 + Math.cos(t * 0.2) * 0.1 + sy,
      10.6
    );
    state.camera.lookAt(0, 1.3, 0);
  });
  return null;
}

export const CoopArenaScene = memo(function CoopArenaScene({
  bossId,
  players,
  heroAnims,
  bossAnim,
  bossEnraged,
  projectiles,
  shakeKey,
  teamFreeze = false,
  teamFury = false,
}: CoopArenaSceneProps) {
  const bossDef = ENEMIES[bossId] || ENEMIES.obsidian_dragon;
  const biome = BIOMES[bossDef.biome] || BIOMES.citadel;
  const ringCol = teamFreeze ? '#7cb8e8' : teamFury ? '#f0c869' : bossEnraged ? '#c9444c' : '#d9a441';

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
      camera={{ position: [0, 3.6, 10.6], fov: 44 }}
      className="h-full w-full"
    >
      <color attach="background" args={[teamFreeze ? '#101d33' : biome.skyColor]} />
      <fog attach="fog" args={[teamFreeze ? '#122440' : biome.fogColor, 13, 30]} />

      <ambientLight intensity={0.44} color={teamFreeze ? '#bfdbfe' : '#efe9dc'} />
      <hemisphereLight
        args={[teamFury ? '#f0c869' : bossEnraged ? '#c9444c' : biome.accentColor, '#0d0c10', 0.55]}
      />
      <directionalLight
        position={[5, 11, 8]}
        intensity={1.55}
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
      <directionalLight
        position={[-7, 5, -4]}
        intensity={0.68}
        color={bossEnraged ? '#c9444c' : biome.accentColor}
      />

      <Stars radius={44} depth={26} count={320} factor={2.5} saturation={0.2} fade speed={0.25} />
      <RaidCameraRig shakeKey={shakeKey} />

      {/* Giant Sculpted Raid Dais */}
      <mesh position={[0, -0.28, 0]} receiveShadow>
        <cylinderGeometry args={[8.5, 8.1, 0.56, 12]} />
        <meshStandardMaterial color={biome.groundColor} roughness={0.94} flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[5.1, 5.32, 12]} />
        <meshBasicMaterial color={ringCol} transparent opacity={0.48} side={THREE.DoubleSide} />
      </mesh>

      {/* Monoliths framing the raid */}
      {[-5.6, -2.0, 2.0, 5.6].map((x, i) => (
        <group key={i} position={[x, 0, -5.0]}>
          <mesh position={[0, 2.3, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.5, 4.6, 6]} />
            <meshStandardMaterial color="#241e30" roughness={0.8} flatShading />
          </mesh>
          <mesh position={[0, 4.85, 0]}>
            <octahedronGeometry args={[0.3, 0]} />
            <meshStandardMaterial color={ringCol} emissive={ringCol} emissiveIntensity={1.9} flatShading />
          </mesh>
        </group>
      ))}

      <ArenaWeather color={teamFury ? '#f0c869' : bossEnraged ? '#e06c75' : biome.accentColor} />

      {/* Up to 4 Squad Heroes */}
      {players.slice(0, 4).map((p, idx) => {
        const pos = HERO_SLOTS[idx] ?? HERO_SLOTS[0];
        return (
          <group
            key={p.peerId}
            position={[pos[0], p.alive ? 0 : -0.22, pos[2]]}
            rotation={[0, 0, p.alive ? 0 : 0.45]}
            scale={p.alive ? 1 : 0.72}
          >
            <HeroModel
              heroClass={p.heroClass}
              weaponKey={p.weaponKey}
              auraKey={p.auraKey}
              animState={p.alive ? (heroAnims[p.peerId] ?? 'idle') : 'hit'}
              position={[0, 0, 0]}
              rotationY={Math.PI * 0.46}
              scale={0.95}
              hasShield={p.alive && p.shield > 0}
              overdrive={p.alive && teamFury}
            />
          </group>
        );
      })}

      {/* Giant Raid Boss */}
      <MonsterModel
        enemyId={bossId}
        animState={bossAnim}
        position={[3.1, 0, 0.1]}
        rotationY={-Math.PI * 0.46}
        enraged={bossEnraged}
      />

      {projectiles.slice(-6).map((p) => (
        <SquadProjectile key={p.id} event={p} />
      ))}
    </Canvas>
  );
});
