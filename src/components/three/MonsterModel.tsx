import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ENEMIES } from '../../data/gameData';
import type { EnemyId } from '../../types/game';

export type MonsterAnimState = 'idle' | 'attack' | 'hit' | 'defeated';

interface MonsterModelProps {
  enemyId: EnemyId;
  animState?: MonsterAnimState;
  position?: [number, number, number];
  rotationY?: number;
  enraged?: boolean;
}

export const MonsterModel = memo(function MonsterModel({
  enemyId,
  animState = 'idle',
  position = [0, 0, 0],
  rotationY = -Math.PI * 0.42,
  enraged = false,
}: MonsterModelProps) {
  const def = ENEMIES[enemyId];
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const obelisksRef = useRef<THREE.Group>(null);
  const animTimer = useRef(0);
  const lastAnim = useRef<MonsterAnimState>('idle');

  const isBoss = def.isBoss;
  const scaleBase =
    enemyId === 'ink_titan'
      ? 1.5
      : enemyId === 'frost_archon'
      ? 1.38
      : enemyId === 'obsidian_dragon'
      ? 1.28
      : isBoss
      ? 1.45
      : 1.05;

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (lastAnim.current !== animState) {
      lastAnim.current = animState;
      animTimer.current = 0;
    }
    animTimer.current += delta;

    const root = rootRef.current;
    const body = bodyRef.current;
    if (root && body) {
      const hover =
        enemyId === 'wraith' ||
        enemyId === 'number_lich' ||
        enemyId === 'ember_elemental' ||
        enemyId === 'obsidian_dragon' ||
        enemyId === 'frost_archon' ||
        enemyId === 'ink_titan';
      const bobSpeed = enraged ? 4.2 : 2.5;
      let y = hover ? 0.38 + Math.sin(t * bobSpeed) * 0.16 : Math.abs(Math.sin(t * (enraged ? 3.4 : 2.2))) * 0.06;
      let lungeX = 0;
      let rotZ = 0;
      let sc = scaleBase;

      if (animState === 'hit') {
        const p = Math.min(1, animTimer.current / 0.28);
        const kick = Math.sin(p * Math.PI);
        lungeX = kick * 0.4;
        rotZ = -kick * 0.24;
        sc = scaleBase * (1 + kick * 0.06);
      } else if (animState === 'attack') {
        const p = Math.min(1, animTimer.current / 0.42);
        const swing = Math.sin(p * Math.PI);
        lungeX = -swing * 0.72;
        rotZ = swing * 0.22;
      } else if (animState === 'defeated') {
        const p = Math.min(1, animTimer.current / 0.7);
        sc = Math.max(0.01, scaleBase * (1 - p));
        rotZ = -p * 1.4;
        y -= p * 0.6;
      }

      root.position.set(position[0] + lungeX, position[1], position[2]);
      root.scale.setScalar(sc);
      body.position.y = y;
      body.rotation.z = rotZ;
    }

    if (leftWingRef.current && rightWingRef.current) {
      const flap = Math.sin(t * (enraged ? 7.0 : 5.2)) * 0.45;
      leftWingRef.current.rotation.z = 0.35 + flap;
      rightWingRef.current.rotation.z = -0.35 - flap;
    }
    if (obelisksRef.current) {
      obelisksRef.current.rotation.y = t * (enraged ? 1.6 : 0.75);
    }
  });

  const hitFlash = animState === 'hit';
  const mainCol = hitFlash ? '#ffffff' : def.primaryColor;
  const glowCol = enraged ? '#ef4444' : def.glowColor;

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]} scale={scaleBase}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[isBoss ? 1.15 : 0.72, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.42} />
      </mesh>
      {enraged && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
          <ringGeometry args={[1.05, 1.32, 32]} />
          <meshBasicMaterial color="#ef4444" transparent opacity={0.7} side={THREE.DoubleSide} />
        </mesh>
      )}

      <group ref={bodyRef}>
        {enemyId === 'goblin' && (
          <group>
            <mesh position={[0, 0.65, 0]} castShadow>
              <boxGeometry args={[0.62, 0.68, 0.44]} />
              <meshStandardMaterial color={def.secondaryColor} roughness={0.8} />
            </mesh>
            <mesh position={[0, 1.24, 0.05]} castShadow>
              <boxGeometry args={[0.56, 0.48, 0.5]} />
              <meshStandardMaterial color={mainCol} roughness={0.65} />
            </mesh>
            {/* Pointed ears */}
            <mesh position={[-0.4, 1.3, 0]} rotation={[0, 0, 1.2]}>
              <coneGeometry args={[0.1, 0.36, 4]} />
              <meshStandardMaterial color={mainCol} />
            </mesh>
            <mesh position={[0.4, 1.3, 0]} rotation={[0, 0, -1.2]}>
              <coneGeometry args={[0.1, 0.36, 4]} />
              <meshStandardMaterial color={mainCol} />
            </mesh>
            {/* Eyes */}
            <mesh position={[-0.14, 1.26, 0.27]}>
              <boxGeometry args={[0.11, 0.08, 0.04]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2} />
            </mesh>
            <mesh position={[0.14, 1.26, 0.27]}>
              <boxGeometry args={[0.11, 0.08, 0.04]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2} />
            </mesh>
            {/* Club */}
            <mesh position={[0.48, 0.72, 0.25]} rotation={[0.7, 0, 0]}>
              <cylinderGeometry args={[0.11, 0.05, 0.75, 6]} />
              <meshStandardMaterial color="#78350f" roughness={0.9} />
            </mesh>
          </group>
        )}

        {enemyId === 'skeleton' && (
          <group>
            <mesh position={[-0.16, 0.32, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.62, 6]} />
              <meshStandardMaterial color={mainCol} />
            </mesh>
            <mesh position={[0.16, 0.32, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.62, 6]} />
              <meshStandardMaterial color={mainCol} />
            </mesh>
            <mesh position={[0, 0.92, 0]} castShadow>
              <boxGeometry args={[0.56, 0.62, 0.34]} />
              <meshStandardMaterial color={mainCol} roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.48, 0]} castShadow>
              <boxGeometry args={[0.46, 0.46, 0.46]} />
              <meshStandardMaterial color={mainCol} roughness={0.5} />
            </mesh>
            <mesh position={[-0.11, 1.48, 0.24]}>
              <boxGeometry args={[0.1, 0.1, 0.04]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.5} />
            </mesh>
            <mesh position={[0.11, 1.48, 0.24]}>
              <boxGeometry args={[0.1, 0.1, 0.04]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.5} />
            </mesh>
            <mesh position={[0.48, 0.92, 0.24]} rotation={[0.55, 0, 0]}>
              <boxGeometry args={[0.08, 0.95, 0.04]} />
              <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.2} />
            </mesh>
          </group>
        )}

        {enemyId === 'wraith' && (
          <group>
            <mesh position={[0, 0.9, 0]} castShadow>
              <coneGeometry args={[0.56, 1.7, 7]} />
              <meshStandardMaterial color={mainCol} roughness={0.4} transparent opacity={0.92} />
            </mesh>
            <mesh position={[0, 1.45, 0.08]}>
              <dodecahedronGeometry args={[0.32, 0]} />
              <meshStandardMaterial color="#0f172a" />
            </mesh>
            <mesh position={[-0.11, 1.48, 0.34]}>
              <octahedronGeometry args={[0.07, 0]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.8} />
            </mesh>
            <mesh position={[0.11, 1.48, 0.34]}>
              <octahedronGeometry args={[0.07, 0]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.8} />
            </mesh>
            <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.68, 0.04, 6, 18]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={1.6} />
            </mesh>
          </group>
        )}

        {enemyId === 'ember_elemental' && (
          <group>
            <mesh position={[0, 1.05, 0]} castShadow>
              <octahedronGeometry args={[0.62, 0]} />
              <meshStandardMaterial
                color={mainCol}
                emissive={mainCol}
                emissiveIntensity={hitFlash ? 2 : 0.9}
                roughness={0.3}
              />
            </mesh>
            {[-0.65, 0.65].map((x, idx) => (
              <mesh key={idx} position={[x, 1.05, 0.15]} rotation={[0.4, 0.2 * (idx ? -1 : 1), 0]}>
                <dodecahedronGeometry args={[0.24, 0]} />
                <meshStandardMaterial color="#450a0a" emissive="#f97316" emissiveIntensity={0.6} />
              </mesh>
            ))}
            <mesh position={[-0.14, 1.15, 0.48]}>
              <boxGeometry args={[0.14, 0.08, 0.06]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3} />
            </mesh>
            <mesh position={[0.14, 1.15, 0.48]}>
              <boxGeometry args={[0.14, 0.08, 0.06]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3} />
            </mesh>
          </group>
        )}

        {enemyId === 'stone_golem' && (
          <group>
            {/* Heavy Pillars */}
            <mesh position={[-0.36, 0.42, 0]} castShadow>
              <boxGeometry args={[0.42, 0.82, 0.46]} />
              <meshStandardMaterial color={def.secondaryColor} roughness={0.9} />
            </mesh>
            <mesh position={[0.36, 0.42, 0]} castShadow>
              <boxGeometry args={[0.42, 0.82, 0.46]} />
              <meshStandardMaterial color={def.secondaryColor} roughness={0.9} />
            </mesh>
            {/* Massive Torso */}
            <mesh position={[0, 1.25, 0]} castShadow>
              <dodecahedronGeometry args={[0.88, 0]} />
              <meshStandardMaterial color={mainCol} roughness={0.9} flatShading />
            </mesh>
            {/* Glowing Runic Core */}
            <mesh position={[0, 1.25, 0.72]}>
              <octahedronGeometry args={[0.24, 0]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.6} flatShading />
            </mesh>
            {/* Giant Arms */}
            <mesh position={[-1.02, 1.0, 0.12]} rotation={[0.2, 0, 0.18]} castShadow>
              <boxGeometry args={[0.48, 1.2, 0.48]} />
              <meshStandardMaterial color={def.secondaryColor} roughness={0.9} />
            </mesh>
            <mesh position={[1.02, 1.0, 0.12]} rotation={[0.2, 0, -0.18]} castShadow>
              <boxGeometry args={[0.48, 1.2, 0.48]} />
              <meshStandardMaterial color={def.secondaryColor} roughness={0.9} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 2.02, 0.1]} castShadow>
              <boxGeometry args={[0.62, 0.44, 0.56]} />
              <meshStandardMaterial color={mainCol} roughness={0.85} />
            </mesh>
            <mesh position={[-0.14, 2.04, 0.4]}>
              <boxGeometry args={[0.14, 0.08, 0.04]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3} />
            </mesh>
            <mesh position={[0.14, 2.04, 0.4]}>
              <boxGeometry args={[0.14, 0.08, 0.04]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3} />
            </mesh>
          </group>
        )}

        {enemyId === 'number_lich' && (
          <group>
            <mesh position={[0, 0.95, 0]} castShadow>
              <coneGeometry args={[0.66, 1.85, 6]} />
              <meshStandardMaterial color={mainCol} roughness={0.5} />
            </mesh>
            <mesh position={[0, 1.88, 0.05]} castShadow>
              <dodecahedronGeometry args={[0.38, 0]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
            </mesh>
            {/* Floating Crown */}
            <mesh position={[0, 2.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.055, 6, 6]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.5} />
            </mesh>
            <mesh position={[-0.12, 1.9, 0.36]}>
              <boxGeometry args={[0.12, 0.09, 0.05]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3} />
            </mesh>
            <mesh position={[0.12, 1.9, 0.36]}>
              <boxGeometry args={[0.12, 0.09, 0.05]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3} />
            </mesh>
            {/* Orbiting Runes */}
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2;
              return (
                <mesh key={i} position={[Math.cos(a) * 0.95, 1.35 + (i % 2) * 0.25, Math.sin(a) * 0.95]}>
                  <octahedronGeometry args={[0.18, 0]} />
                  <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.2} />
                </mesh>
              );
            })}
          </group>
        )}

        {enemyId === 'obsidian_dragon' && (
          <group>
            {/* Dragon Body */}
            <mesh position={[0, 1.2, 0]} rotation={[0.2, 0, 0]} castShadow>
              <dodecahedronGeometry args={[0.78, 0]} />
              <meshStandardMaterial color={mainCol} metalness={0.75} roughness={0.28} flatShading />
            </mesh>
            {/* Chest Core */}
            <mesh position={[0, 1.2, 0.62]}>
              <octahedronGeometry args={[0.28, 0]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3} flatShading />
            </mesh>
            {/* Neck & Head */}
            <mesh position={[0, 1.92, 0.42]} rotation={[0.35, 0, 0]} castShadow>
              <boxGeometry args={[0.42, 0.72, 0.42]} />
              <meshStandardMaterial color={def.secondaryColor} metalness={0.7} roughness={0.28} />
            </mesh>
            <mesh position={[0, 2.28, 0.72]} castShadow>
              <boxGeometry args={[0.56, 0.42, 0.78]} />
              <meshStandardMaterial color={mainCol} metalness={0.75} roughness={0.2} />
            </mesh>
            {/* Horns */}
            <mesh position={[-0.26, 2.65, 0.42]} rotation={[-0.5, 0, 0.25]}>
              <coneGeometry args={[0.09, 0.56, 5]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[0.26, 2.65, 0.42]} rotation={[-0.5, 0, -0.25]}>
              <coneGeometry args={[0.09, 0.56, 5]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={1.6} />
            </mesh>
            {/* Eyes */}
            <mesh position={[-0.16, 2.34, 1.12]}>
              <boxGeometry args={[0.12, 0.08, 0.05]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3.5} />
            </mesh>
            <mesh position={[0.16, 2.34, 1.12]}>
              <boxGeometry args={[0.12, 0.08, 0.05]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3.5} />
            </mesh>
            {/* Flapping Wings */}
            <mesh ref={leftWingRef} position={[-1.08, 1.65, -0.15]} castShadow>
              <boxGeometry args={[1.65, 0.1, 0.95]} />
              <meshStandardMaterial
                color="#1e293b"
                emissive={glowCol}
                emissiveIntensity={0.35}
                metalness={0.7}
                roughness={0.3}
              />
            </mesh>
            <mesh ref={rightWingRef} position={[1.08, 1.65, -0.15]} castShadow>
              <boxGeometry args={[1.65, 0.1, 0.95]} />
              <meshStandardMaterial
                color="#1e293b"
                emissive={glowCol}
                emissiveIntensity={0.35}
                metalness={0.7}
                roughness={0.3}
              />
            </mesh>
          </group>
        )}

        {enemyId === 'ink_titan' && (
          <group>
            {/* Colossal Torso */}
            <mesh position={[0, 1.25, 0]} castShadow>
              <dodecahedronGeometry args={[0.92, 0]} />
              <meshStandardMaterial color={mainCol} metalness={0.7} roughness={0.28} flatShading />
            </mesh>
            {/* Cosmic Ink Core */}
            <mesh position={[0, 1.25, 0.7]}>
              <octahedronGeometry args={[0.3, 0]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3.2} flatShading />
            </mesh>
            <mesh position={[0, 1.25, 0]} rotation={[Math.PI / 2.4, 0, 0]}>
              <torusGeometry args={[1.25, 0.05, 6, 28]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={1.8} />
            </mesh>
            {/* Shoulders & Giant Floating Arms */}
            <mesh position={[-1.18, 1.15, 0.1]} rotation={[0.2, 0, 0.2]} castShadow>
              <boxGeometry args={[0.5, 1.35, 0.5]} />
              <meshStandardMaterial color={def.secondaryColor} metalness={0.6} roughness={0.3} />
            </mesh>
            <mesh position={[1.18, 1.15, 0.1]} rotation={[0.2, 0, -0.2]} castShadow>
              <boxGeometry args={[0.5, 1.35, 0.5]} />
              <meshStandardMaterial color={def.secondaryColor} metalness={0.6} roughness={0.3} />
            </mesh>
            {/* Head & Horned Rune Crown */}
            <mesh position={[0, 2.2, 0.1]} castShadow>
              <octahedronGeometry args={[0.52, 0]} />
              <meshStandardMaterial color="#0f172a" metalness={0.85} roughness={0.18} />
            </mesh>
            <mesh position={[0, 2.66, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.48, 0.06, 6, 8]} />
              <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={2.4} />
            </mesh>
            <mesh position={[-0.16, 2.22, 0.48]}>
              <boxGeometry args={[0.16, 0.08, 0.06]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3.5} />
            </mesh>
            <mesh position={[0.16, 2.22, 0.48]}>
              <boxGeometry args={[0.16, 0.08, 0.06]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3.5} />
            </mesh>
            {/* 4 Orbiting Monoliths */}
            <group ref={obelisksRef} position={[0, 1.35, 0]}>
              {[0, 1, 2, 3].map((i) => {
                const a = (i / 4) * Math.PI * 2;
                return (
                  <mesh key={i} position={[Math.cos(a) * 1.45, Math.sin(i * 1.5) * 0.35, Math.sin(a) * 1.45]}>
                    <boxGeometry args={[0.2, 0.72, 0.2]} />
                    <meshStandardMaterial color="#0f172a" emissive={glowCol} emissiveIntensity={0.8} />
                  </mesh>
                );
              })}
            </group>
          </group>
        )}

        {enemyId === 'frost_archon' && (
          <group>
            {/* Glacial Crystalline Body */}
            <mesh position={[0, 1.2, 0]} castShadow>
              <octahedronGeometry args={[0.78, 0]} />
              <meshStandardMaterial
                color={mainCol}
                emissive={glowCol}
                emissiveIntensity={0.28}
                metalness={0.55}
                roughness={0.22}
                flatShading
              />
            </mesh>
            {/* Lower Ice Skirt */}
            <mesh position={[0, 0.45, 0]} castShadow>
              <coneGeometry args={[0.68, 1.0, 6]} />
              <meshStandardMaterial color={def.secondaryColor} roughness={0.25} metalness={0.5} />
            </mesh>
            {/* Head & Ice Crown */}
            <mesh position={[0, 2.08, 0.06]} castShadow>
              <dodecahedronGeometry args={[0.42, 0]} />
              <meshStandardMaterial color="#e0f2fe" roughness={0.2} metalness={0.3} />
            </mesh>
            {[-0.32, 0, 0.32].map((x, idx) => (
              <mesh key={idx} position={[x, 2.55 + (idx === 1 ? 0.14 : 0), 0.05]}>
                <coneGeometry args={[0.09, idx === 1 ? 0.56 : 0.4, 4]} />
                <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={2.2} />
              </mesh>
            ))}
            {/* Glowing Eyes */}
            <mesh position={[-0.13, 2.1, 0.42]}>
              <boxGeometry args={[0.12, 0.08, 0.05]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3.4} />
            </mesh>
            <mesh position={[0.13, 2.1, 0.42]}>
              <boxGeometry args={[0.12, 0.08, 0.05]} />
              <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={3.4} />
            </mesh>
            {/* Frost Wing Spires */}
            {[-0.95, 0.95].map((x, idx) => (
              <mesh
                key={idx}
                position={[x, 1.38, -0.1]}
                rotation={[0, 0, idx === 0 ? 0.55 : -0.55]}
                castShadow
              >
                <coneGeometry args={[0.24, 1.4, 5]} />
                <meshStandardMaterial color={glowCol} emissive={glowCol} emissiveIntensity={0.9} transparent opacity={0.92} />
              </mesh>
            ))}
            {/* Orbiting Ice Shards */}
            <group ref={obelisksRef} position={[0, 1.25, 0]}>
              {[0, 1, 2, 3, 4].map((i) => {
                const a = (i / 5) * Math.PI * 2;
                return (
                  <mesh key={i} position={[Math.cos(a) * 1.28, Math.sin(i * 2) * 0.25, Math.sin(a) * 1.28]}>
                    <octahedronGeometry args={[0.16, 0]} />
                    <meshStandardMaterial color="#e0f2fe" emissive={glowCol} emissiveIntensity={1.8} />
                  </mesh>
                );
              })}
            </group>
          </group>
        )}
      </group>
    </group>
  );
});
