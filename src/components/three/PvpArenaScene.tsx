import { memo, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { BIOMES } from '../../data/gameData';
import type { BiomeId, HeroClass } from '../../types/game';
import { HeroModel, type HeroAnimState } from './HeroModel';

const _pvpDummy = new THREE.Object3D();

export interface PvpProjectileEvent {
  id: number;
  fromLeft: boolean;
  color: string;
  isSpell?: boolean;
  isCrit?: boolean;
  isCurse?: boolean;
}

export interface PvpHeroVisual {
  heroClass: HeroClass;
  weaponKey: string;
  auraKey: string;
  anim: HeroAnimState;
  hasShield: boolean;
  overdrive: boolean;
}

interface PvpArenaSceneProps {
  biomeId: BiomeId;
  leftHero: PvpHeroVisual;
  rightHero: PvpHeroVisual;
  projectiles: PvpProjectileEvent[];
  shakeKey: number;
  timeFrozen?: boolean;
  suddenDeath?: boolean;
}

function ArenaWeather({ color, count = 20 }: { color: string; count?: number }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const particles = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: ((i * 7.1) % 14) - 7,
        y: (i * 1.15) % 6,
        z: ((i * 3.9) % 8) - 5,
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
      _pvpDummy.position.set(
        p.x + Math.sin(t * 0.7 + i) * 0.35,
        ((p.y + t * p.speed) % 6.2) + 0.2,
        p.z
      );
      _pvpDummy.rotation.set(0, 0, 0);
      _pvpDummy.scale.set(1, 1, 1);
      _pvpDummy.updateMatrix();
      mesh.setMatrixAt(i, _pvpDummy.matrix);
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

function DuelBrazier({ position, color }: { position: [number, number, number]; color: string }) {
  const flameRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (flameRef.current) {
      flameRef.current.scale.y = 0.9 + Math.sin(state.clock.elapsedTime * 11 + position[0]) * 0.2;
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.85, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 1.7, 6]} />
        <meshStandardMaterial color="#2a2533" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0, 1.74, 0]}>
        <cylinderGeometry args={[0.32, 0.18, 0.24, 6]} />
        <meshStandardMaterial color="#3c3547" metalness={0.5} roughness={0.6} flatShading />
      </mesh>
      <mesh ref={flameRef} position={[0, 2.08, 0]}>
        <coneGeometry args={[0.22, 0.56, 5]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.6} flatShading />
      </mesh>
    </group>
  );
}

function DuelProjectile({ event }: { event: PvpProjectileEvent }) {
  const ref = useRef<THREE.Mesh>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    progress.current += delta * (event.isSpell ? 2.4 : 3.2);
    const p = Math.min(1, progress.current);
    if (!ref.current) return;
    const startX = event.fromLeft ? -2.1 : 2.1;
    const endX = event.fromLeft ? 2.2 : -2.2;
    ref.current.position.x = THREE.MathUtils.lerp(startX, endX, p);
    ref.current.position.y =
      1.45 + Math.sin(p * Math.PI) * (event.isSpell ? 1.15 : event.isCurse ? 0.9 : 0.45);
    ref.current.rotation.z += delta * 12;
    ref.current.rotation.x += delta * 9;
    const s = event.isSpell ? 1.75 : event.isCrit ? 1.38 : 1.0;
    ref.current.scale.setScalar(p >= 1 ? 0.001 : s);
  });

  return (
    <mesh ref={ref} position={[event.fromLeft ? -2.1 : 2.1, 1.45, 0.2]}>
      <octahedronGeometry args={[0.25, 0]} />
      <meshStandardMaterial
        color={event.color}
        emissive={event.color}
        emissiveIntensity={3.0}
        flatShading
      />
    </mesh>
  );
}

function DuelHitBurst({ event }: { event: PvpProjectileEvent }) {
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
    const t = Math.max(0, age.current - 0.17);
    const visible = t > 0 && t < 0.55;
    mesh.visible = visible;
    if (!visible) return;
    const spread = t * (event.isSpell ? 4.0 : 2.7);
    const scale = Math.max(0.01, 1 - t / 0.55) * (event.isCrit ? 1.25 : 1);
    for (let idx = 0; idx < dirs.length; idx++) {
      const d = dirs[idx];
      _pvpDummy.position.set(d[0] * spread, d[1] * spread, d[2] * spread);
      _pvpDummy.rotation.set(0, 0, 0);
      _pvpDummy.scale.setScalar(scale);
      _pvpDummy.updateMatrix();
      mesh.setMatrixAt(idx, _pvpDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, dirs.length]}
      position={[event.fromLeft ? 2.5 : -2.5, 1.45, 0.2]}
      visible={false}
      frustumCulled={false}
    >
      <octahedronGeometry args={[0.14, 0]} />
      <meshStandardMaterial
        color={event.color}
        emissive={event.color}
        emissiveIntensity={2.6}
        flatShading
      />
    </instancedMesh>
  );
}

function DuelCameraRig({ shakeKey }: { shakeKey: number }) {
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
      Math.sin(t * 0.28) * 0.35 + sx,
      3.15 + Math.cos(t * 0.22) * 0.1 + sy,
      9.2
    );
    state.camera.lookAt(0, 1.25, 0);
  });
  return null;
}

export const PvpArenaScene = memo(function PvpArenaScene({
  biomeId,
  leftHero,
  rightHero,
  projectiles,
  shakeKey,
  timeFrozen = false,
  suddenDeath = false,
}: PvpArenaSceneProps) {
  const biome = BIOMES[biomeId] || BIOMES.citadel;
  const lineCol = suddenDeath ? '#c9444c' : timeFrozen ? '#7cb8e8' : '#d9a441';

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
      camera={{ position: [0, 3.15, 9.2], fov: 44 }}
      className="h-full w-full"
    >
      <color attach="background" args={[timeFrozen ? '#101d33' : biome.skyColor]} />
      <fog attach="fog" args={[timeFrozen ? '#122440' : biome.fogColor, 11, 28]} />

      {/* 3-Point Dramatic Duel Lighting */}
      <ambientLight intensity={0.44} color={timeFrozen ? '#bfdbfe' : '#efe9dc'} />
      <hemisphereLight args={[suddenDeath ? '#c9444c' : biome.accentColor, '#0d0c10', 0.55]} />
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
      <directionalLight
        position={[-6, 5, -4]}
        intensity={0.68}
        color={suddenDeath ? '#c9444c' : biome.accentColor}
      />

      <Stars radius={40} depth={25} count={320} factor={2.5} saturation={0.2} fade speed={0.25} />
      <DuelCameraRig shakeKey={shakeKey} />

      {/* Sculpted Octagonal Stone Dueling Dais */}
      <mesh position={[0, -0.26, 0]} receiveShadow>
        <cylinderGeometry args={[7.4, 7.0, 0.52, 8]} />
        <meshStandardMaterial color={biome.groundColor} roughness={0.94} flatShading />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <ringGeometry args={[4.05, 4.25, 8]} />
        <meshBasicMaterial color={lineCol} transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      {/* Center Dividing Duel Line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <planeGeometry args={[0.1, 7.6]} />
        <meshBasicMaterial color={lineCol} transparent opacity={suddenDeath ? 0.9 : 0.45} />
      </mesh>

      {/* Decorative Pillars & Braziers (emissive only, zero extra pointLights) */}
      <DuelBrazier position={[-4.6, 0, -2.2]} color="#f09a3e" />
      <DuelBrazier position={[4.6, 0, -2.2]} color={suddenDeath ? '#c9444c' : '#b197fc'} />

      {[-3.1, 0, 3.1].map((x, i) => (
        <group key={i} position={[x, 0, -4.4]}>
          <mesh position={[0, 2.2, 0]} castShadow>
            <cylinderGeometry args={[0.38, 0.48, 4.4, 6]} />
            <meshStandardMaterial color="#252031" roughness={0.78} flatShading />
          </mesh>
          <mesh position={[0, 4.65, 0]}>
            <octahedronGeometry args={[0.28, 0]} />
            <meshStandardMaterial
              color={lineCol}
              emissive={lineCol}
              emissiveIntensity={1.9}
              flatShading
            />
          </mesh>
        </group>
      ))}

      <ArenaWeather color={suddenDeath ? '#e06c75' : biome.accentColor} />

      {/* Left Fighter (Local Player) */}
      <HeroModel
        heroClass={leftHero.heroClass}
        weaponKey={leftHero.weaponKey}
        auraKey={leftHero.auraKey}
        animState={leftHero.anim}
        position={[-2.65, 0, 0.2]}
        rotationY={Math.PI * 0.46}
        scale={1.12}
        hasShield={leftHero.hasShield}
        overdrive={leftHero.overdrive}
      />

      {/* Right Fighter (Opponent / AI Ghost) */}
      <HeroModel
        heroClass={rightHero.heroClass}
        weaponKey={rightHero.weaponKey}
        auraKey={rightHero.auraKey}
        animState={rightHero.anim}
        position={[2.65, 0, 0.2]}
        rotationY={-Math.PI * 0.46}
        scale={1.12}
        hasShield={rightHero.hasShield}
        overdrive={rightHero.overdrive}
      />

      {projectiles.slice(-4).map((p) => (
        <group key={p.id}>
          <DuelProjectile event={p} />
          <DuelHitBurst event={p} />
        </group>
      ))}
    </Canvas>
  );
});
