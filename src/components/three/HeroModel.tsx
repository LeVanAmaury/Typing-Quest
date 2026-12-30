import { memo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { getAuraColor, getWeaponColor } from '../../data/gameData';
import type { HeroClass } from '../../types/game';

export type HeroAnimState = 'idle' | 'attack' | 'spell' | 'hit' | 'victory';

interface HeroModelProps {
  heroClass: HeroClass;
  weaponKey?: string;
  auraKey?: string;
  animState?: HeroAnimState;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  hasShield?: boolean;
  overdrive?: boolean;
}

export const HeroModel = memo(function HeroModel({
  heroClass,
  weaponKey = 'starter',
  auraKey = 'aura_none',
  animState = 'idle',
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  hasShield = false,
  overdrive = false,
}: HeroModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const capeRef = useRef<THREE.Mesh>(null);
  const slashRef = useRef<THREE.Mesh>(null);
  const auraRef = useRef<THREE.Group>(null);
  const staffCrystalRef = useRef<THREE.Mesh>(null);
  const animTimer = useRef(0);
  const lastAnim = useRef<HeroAnimState>('idle');

  const weaponColor = getWeaponColor(weaponKey);
  const auraColor = getAuraColor(auraKey);
  const isUpgradedWeapon = weaponKey !== 'starter';

  const armorColor =
    heroClass === 'Berserker' ? '#7f2329' : heroClass === 'Tank' ? '#363b4a' : '#3d2c63';
  const trimColor =
    heroClass === 'Berserker' ? '#d9a441' : heroClass === 'Tank' ? '#d9a441' : '#b197fc';
  const cloakColor =
    heroClass === 'Berserker' ? '#5e171c' : heroClass === 'Tank' ? '#24304a' : '#261b40';

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (lastAnim.current !== animState) {
      lastAnim.current = animState;
      animTimer.current = 0;
    }
    animTimer.current += delta;

    const root = rootRef.current;
    const body = bodyRef.current;
    const rArm = rightArmRef.current;
    const lArm = leftArmRef.current;

    if (root && body && rArm && lArm) {
      // Subtle breathing
      let bobY = Math.sin(t * 2.8) * 0.04;
      let lungeX = 0;
      let leanZ = 0;
      let rArmX = Math.sin(t * 2.2) * 0.08 - 0.15;
      let lArmX = -Math.sin(t * 2.2) * 0.08 + 0.1;

      if (animState === 'attack') {
        const p = Math.min(1, animTimer.current / 0.35);
        const swing = Math.sin(p * Math.PI);
        lungeX = swing * 0.55;
        leanZ = -swing * 0.22;
        rArmX = -1.7 * swing - 0.2;
        lArmX = swing * 0.6;
        bobY += swing * 0.12;
      } else if (animState === 'spell') {
        const p = Math.min(1, animTimer.current / 0.6);
        const lift = Math.sin(p * Math.PI);
        bobY += lift * 0.38;
        rArmX = -2.2 * lift;
        lArmX = -2.0 * lift;
      } else if (animState === 'hit') {
        const p = Math.min(1, animTimer.current / 0.32);
        const recoil = Math.sin(p * Math.PI);
        lungeX = -recoil * 0.35;
        leanZ = recoil * 0.25;
      } else if (animState === 'victory') {
        bobY = Math.abs(Math.sin(t * 5.2)) * 0.22;
        rArmX = -2.1 + Math.sin(t * 8) * 0.2;
        lArmX = -1.9 - Math.sin(t * 8) * 0.2;
      }

      root.position.set(position[0] + lungeX, position[1], position[2]);
      body.position.y = bobY;
      body.rotation.z = leanZ;
      rArm.rotation.x = rArmX;
      lArm.rotation.x = lArmX;
    }

    if (auraRef.current) {
      auraRef.current.rotation.y = t * (overdrive ? 3.0 : 1.4);
      auraRef.current.rotation.x = Math.sin(t * 0.8) * 0.18;
    }
    if (capeRef.current) {
      capeRef.current.rotation.x = 0.2 + Math.sin(t * 3.8) * (animState === 'attack' ? 0.22 : 0.08);
    }
    if (slashRef.current) {
      const showSlash = animState === 'attack' && animTimer.current < 0.28;
      slashRef.current.visible = showSlash;
      if (showSlash) {
        const sp = animTimer.current / 0.28;
        slashRef.current.rotation.z = -1.2 + sp * 2.4;
        slashRef.current.scale.setScalar(0.8 + sp * 0.6);
      }
    }
    if (staffCrystalRef.current) {
      staffCrystalRef.current.rotation.y = t * 2.5;
      staffCrystalRef.current.position.y = 1.15 + Math.sin(t * 4) * 0.06;
    }
  });

  return (
    <group ref={rootRef} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Ground Contact Shadow Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <circleGeometry args={[0.72, 24]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.38} />
      </mesh>

      {/* Overdrive Golden Ring */}
      {overdrive && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
          <ringGeometry args={[0.88, 1.08, 32]} />
          <meshBasicMaterial color="#fbbf24" transparent opacity={0.85} side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* Translucent Shield Bubble */}
      {hasShield && (
        <mesh position={[0, 1.0, 0]}>
          <icosahedronGeometry args={[1.18, 1]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={0.45}
            transparent
            opacity={0.18}
            wireframe
          />
        </mesh>
      )}

      {/* Dynamic Slash Arc during attack */}
      <mesh ref={slashRef} position={[0.45, 1.15, 0.65]} rotation={[0.2, 0.3, 0]} visible={false}>
        <torusGeometry args={[0.92, 0.09, 6, 18, Math.PI * 0.85]} />
        <meshStandardMaterial
          color={overdrive ? '#fbbf24' : weaponColor}
          emissive={overdrive ? '#fbbf24' : weaponColor}
          emissiveIntensity={2.8}
          transparent
          opacity={0.9}
        />
      </mesh>

      {/* Orbiting Aura Particles */}
      {auraColor && (
        <group ref={auraRef} position={[0, 0.95, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const angle = (i / 6) * Math.PI * 2;
            const radius = 0.88;
            return (
              <mesh
                key={i}
                position={[
                  Math.cos(angle) * radius,
                  Math.sin(i * 1.7) * 0.35,
                  Math.sin(angle) * radius,
                ]}
              >
                <octahedronGeometry args={[0.09, 0]} />
                <meshStandardMaterial
                  color={auraColor}
                  emissive={auraColor}
                  emissiveIntensity={2.2}
                />
              </mesh>
            );
          })}
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.78, 0]}>
            <ringGeometry args={[0.7, 0.84, 32]} />
            <meshBasicMaterial
              color={auraColor}
              transparent
              opacity={0.55}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Articulated Body */}
      <group ref={bodyRef}>
        {/* Boots / Legs */}
        <mesh position={[-0.2, 0.3, 0]} castShadow>
          <boxGeometry args={[0.24, 0.56, 0.28]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
        <mesh position={[0.2, 0.3, 0]} castShadow>
          <boxGeometry args={[0.24, 0.56, 0.28]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>

        {/* Torso */}
        <mesh position={[0, 0.92, 0]} castShadow>
          <boxGeometry args={[0.74, 0.78, 0.44]} />
          <meshStandardMaterial color={armorColor} roughness={0.48} metalness={0.35} flatShading />
        </mesh>

        {/* Belt / Chest Emblem */}
        <mesh position={[0, 0.65, 0]}>
          <boxGeometry args={[0.78, 0.14, 0.48]} />
          <meshStandardMaterial color={trimColor} metalness={0.75} roughness={0.25} flatShading />
        </mesh>
        <mesh position={[0, 0.96, 0.24]}>
          <octahedronGeometry args={[0.14, 0]} />
          <meshStandardMaterial
            color={trimColor}
            emissive={trimColor}
            emissiveIntensity={1.1}
            flatShading
          />
        </mesh>

        {/* Cape */}
        <mesh ref={capeRef} position={[0, 0.86, -0.28]} rotation={[0.18, 0, 0]} castShadow>
          <boxGeometry args={[0.68, 0.95, 0.08]} />
          <meshStandardMaterial color={cloakColor} roughness={0.9} flatShading />
        </mesh>

        {/* Pauldrons */}
        <mesh position={[-0.5, 1.2, 0]} castShadow>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color={trimColor} metalness={0.65} roughness={0.3} flatShading />
        </mesh>
        <mesh position={[0.5, 1.2, 0]} castShadow>
          <dodecahedronGeometry args={[0.22, 0]} />
          <meshStandardMaterial color={trimColor} metalness={0.65} roughness={0.3} flatShading />
        </mesh>

        {/* Head */}
        <group position={[0, 1.56, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.54, 0.52, 0.52]} />
            <meshStandardMaterial color="#f8d5b8" roughness={0.65} />
          </mesh>
          {/* Glowing Eyes */}
          <mesh position={[-0.12, 0.04, 0.27]}>
            <boxGeometry args={[0.1, 0.07, 0.03]} />
            <meshStandardMaterial
              color={trimColor}
              emissive={trimColor}
              emissiveIntensity={1.5}
            />
          </mesh>
          <mesh position={[0.12, 0.04, 0.27]}>
            <boxGeometry args={[0.1, 0.07, 0.03]} />
            <meshStandardMaterial
              color={trimColor}
              emissive={trimColor}
              emissiveIntensity={1.5}
            />
          </mesh>

          {/* Class Headgear */}
          {heroClass === 'Berserker' && (
            <group>
              <mesh position={[0, 0.24, 0]}>
                <boxGeometry args={[0.6, 0.2, 0.58]} />
                <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.3} />
              </mesh>
              <mesh position={[-0.36, 0.36, 0]} rotation={[0, 0, 0.65]}>
                <coneGeometry args={[0.09, 0.42, 6]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
              </mesh>
              <mesh position={[0.36, 0.36, 0]} rotation={[0, 0, -0.65]}>
                <coneGeometry args={[0.09, 0.42, 6]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
              </mesh>
            </group>
          )}
          {heroClass === 'Tank' && (
            <group>
              <mesh position={[0, 0.14, 0.02]}>
                <boxGeometry args={[0.62, 0.4, 0.6]} />
                <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.08, 0.32]}>
                <boxGeometry args={[0.42, 0.1, 0.05]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#38bdf8"
                  emissiveIntensity={1.4}
                />
              </mesh>
              <mesh position={[0, 0.48, -0.02]} rotation={[0.15, 0, 0]}>
                <boxGeometry args={[0.12, 0.34, 0.46]} />
                <meshStandardMaterial color="#0284c7" roughness={0.5} />
              </mesh>
            </group>
          )}
          {heroClass === 'Mage' && (
            <group>
              <mesh position={[0, 0.24, 0]}>
                <cylinderGeometry args={[0.56, 0.56, 0.06, 8]} />
                <meshStandardMaterial color="#312e81" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.62, -0.06]} rotation={[-0.18, 0, 0]}>
                <coneGeometry args={[0.34, 0.85, 7]} />
                <meshStandardMaterial color="#4338ca" roughness={0.55} />
              </mesh>
              <mesh position={[0, 0.32, 0]}>
                <torusGeometry args={[0.31, 0.04, 6, 12]} />
                <meshStandardMaterial
                  color="#22d3ee"
                  emissive="#22d3ee"
                  emissiveIntensity={1.2}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Right Arm + Main Weapon */}
        <group ref={rightArmRef} position={[0.54, 1.12, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.22, 0.52, 0.22]} />
            <meshStandardMaterial color={armorColor} roughness={0.5} />
          </mesh>

          {/* Berserker Greataxe */}
          {heroClass === 'Berserker' && (
            <group position={[0.04, -0.42, 0.26]} rotation={[0.6, 0, 0]}>
              <mesh position={[0, 0.4, 0]}>
                <cylinderGeometry args={[0.045, 0.055, 1.25, 6]} />
                <meshStandardMaterial color="#78350f" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.82, 0.16]} rotation={[0, Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.26, 0.14, 0.09, 5]} />
                <meshStandardMaterial
                  color={weaponColor}
                  emissive={weaponColor}
                  emissiveIntensity={isUpgradedWeapon ? 1.5 : 0.25}
                  metalness={0.8}
                  roughness={0.2}
                />
              </mesh>
              <mesh position={[0, 0.82, -0.16]} rotation={[0, Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.22, 0.12, 0.09, 5]} />
                <meshStandardMaterial
                  color={weaponColor}
                  emissive={weaponColor}
                  emissiveIntensity={isUpgradedWeapon ? 1.5 : 0.25}
                  metalness={0.8}
                  roughness={0.2}
                />
              </mesh>
            </group>
          )}

          {/* Tank Broadsword */}
          {heroClass === 'Tank' && (
            <group position={[0.02, -0.42, 0.24]} rotation={[0.7, 0, 0]}>
              <mesh position={[0, 0.1, 0]}>
                <boxGeometry args={[0.38, 0.08, 0.09]} />
                <meshStandardMaterial color="#fbbf24" metalness={0.8} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.65, 0]}>
                <boxGeometry args={[0.14, 1.05, 0.05]} />
                <meshStandardMaterial
                  color={weaponColor}
                  emissive={weaponColor}
                  emissiveIntensity={isUpgradedWeapon ? 1.5 : 0.2}
                  metalness={0.85}
                  roughness={0.18}
                />
              </mesh>
            </group>
          )}

          {/* Mage Staff */}
          {heroClass === 'Mage' && (
            <group position={[0.04, -0.42, 0.2]} rotation={[0.25, 0, 0]}>
              <mesh position={[0, 0.35, 0]}>
                <cylinderGeometry args={[0.04, 0.05, 1.35, 6]} />
                <meshStandardMaterial color="#581c87" roughness={0.6} />
              </mesh>
              <mesh ref={staffCrystalRef} position={[0, 1.15, 0]}>
                <octahedronGeometry args={[0.2, 0]} />
                <meshStandardMaterial
                  color={isUpgradedWeapon ? weaponColor : '#22d3ee'}
                  emissive={isUpgradedWeapon ? weaponColor : '#22d3ee'}
                  emissiveIntensity={2.1}
                />
              </mesh>
            </group>
          )}
        </group>

        {/* Left Arm + Offhand */}
        <group ref={leftArmRef} position={[-0.54, 1.12, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <boxGeometry args={[0.22, 0.52, 0.22]} />
            <meshStandardMaterial color={armorColor} roughness={0.5} />
          </mesh>

          {heroClass === 'Tank' && (
            <group position={[-0.14, -0.26, 0.22]}>
              <mesh castShadow>
                <boxGeometry args={[0.12, 0.85, 0.62]} />
                <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
              </mesh>
              <mesh position={[-0.07, 0, 0]}>
                <boxGeometry args={[0.04, 0.65, 0.44]} />
                <meshStandardMaterial
                  color="#38bdf8"
                  emissive="#38bdf8"
                  emissiveIntensity={0.65}
                  metalness={0.6}
                />
              </mesh>
            </group>
          )}

          {heroClass === 'Berserker' && (
            <group position={[-0.02, -0.4, 0.22]} rotation={[0.6, 0, 0]}>
              <mesh position={[0, 0.3, 0]}>
                <cylinderGeometry args={[0.038, 0.045, 0.9, 6]} />
                <meshStandardMaterial color="#78350f" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.64, 0.14]} rotation={[0, Math.PI / 2, 0]}>
                <cylinderGeometry args={[0.2, 0.1, 0.08, 5]} />
                <meshStandardMaterial
                  color={weaponColor}
                  emissive={weaponColor}
                  emissiveIntensity={isUpgradedWeapon ? 1.4 : 0.2}
                  metalness={0.8}
                />
              </mesh>
            </group>
          )}

          {heroClass === 'Mage' && (
            <mesh position={[-0.1, -0.2, 0.32]} rotation={[0.2, 0.4, 0.2]}>
              <boxGeometry args={[0.3, 0.38, 0.08]} />
              <meshStandardMaterial
                color="#7c3aed"
                emissive="#a855f7"
                emissiveIntensity={0.7}
              />
            </mesh>
          )}
        </group>
      </group>
    </group>
  );
});
