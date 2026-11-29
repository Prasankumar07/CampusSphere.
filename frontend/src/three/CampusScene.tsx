import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float, OrbitControls, Sparkles } from '@react-three/drei'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

function FitCamera() {
  const camera = useThree((state) => state.camera)
  const { width, height } = useThree((state) => state.size)

  useEffect(() => {
    if (!width || !height) return

    if (!(camera instanceof THREE.PerspectiveCamera)) return

    const aspect = width / height
    const distance = camera.position.length()
    const requiredFov = THREE.MathUtils.radToDeg(
      2 * Math.atan(2.75 / (distance * aspect)),
    )
    camera.fov = THREE.MathUtils.clamp(requiredFov, 45, 72)
    camera.updateProjectionMatrix()
  }, [camera, height, width])

  return null
}

function Core() {
  const group = useRef<THREE.Group | null>(null)
  useFrame((state, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.12
      group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.25) * 0.08
    }
  })

  return (
    <Float speed={1.4} rotationIntensity={0.15} floatIntensity={0.35}>
      <group ref={group}>
        <mesh>
          <icosahedronGeometry args={[1.42, 2]} />
          <meshStandardMaterial color="#101b38" roughness={0.35} metalness={0.65} emissive="#263d82" emissiveIntensity={0.25} />
        </mesh>
        <mesh scale={1.012}>
          <icosahedronGeometry args={[1.42, 2]} />
          <meshBasicMaterial color="#7dd3fc" wireframe transparent opacity={0.22} />
        </mesh>
        {[0, 1, 2].map((ring) => (
          <mesh key={ring} rotation={[Math.PI / 2.8 + ring * 0.7, ring * 0.9, ring * 0.35]}>
            <torusGeometry args={[1.75 + ring * 0.12, 0.012, 8, 128]} />
            <meshBasicMaterial color={ring === 1 ? '#a78bfa' : '#38bdf8'} transparent opacity={0.5} />
          </mesh>
        ))}
        {([
          [-1.45, 0.65, 0.55],
          [1.3, 0.85, -0.2],
          [0.35, -1.5, 0.65],
          [1.48, -0.45, 0.2],
        ] as [number, number, number][]).map((position, index) => (
          <Float key={index} speed={2 + index * 0.2}>
            <mesh position={position}>
              <sphereGeometry args={[0.09, 16, 16]} />
              <meshBasicMaterial color={index % 2 ? '#a78bfa' : '#67e8f9'} />
            </mesh>
          </Float>
        ))}
      </group>
    </Float>
  )
}

function ConnectionLines() {
  const points = useMemo(() => {
    const result: THREE.Vector3[] = []
    for (let i = 0; i < 16; i += 1) {
      const angle = (i / 16) * Math.PI * 2
      result.push(new THREE.Vector3(Math.cos(angle) * 2.15, Math.sin(angle * 2) * 1.25, Math.sin(angle) * 1.1))
    }
    return result
  }, [])

  return (
    <>
      {points.map((point, index) => (
        <mesh key={index} position={point}>
          <sphereGeometry args={[0.018, 8, 8]} />
          <meshBasicMaterial color="#7dd3fc" transparent opacity={0.7} />
        </mesh>
      ))}
    </>
  )
}

export default function CampusScene() {
  return (
    <Canvas camera={{ position: [0, 0, 5.2], fov: 60 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
      <FitCamera />
      <ambientLight intensity={0.8} />
      <pointLight position={[3, 4, 4]} intensity={18} color="#60a5fa" />
      <pointLight position={[-3, -2, 2]} intensity={12} color="#8b5cf6" />
      <Core />
      <ConnectionLines />
      <Sparkles count={28} scale={[5, 4, 3]} size={1.2} speed={0.18} color="#93c5fd" opacity={0.45} />
      <OrbitControls enableZoom={false} enablePan={false} rotateSpeed={0.35} minPolarAngle={Math.PI / 2.5} maxPolarAngle={Math.PI / 1.65} />
    </Canvas>
  )
}
