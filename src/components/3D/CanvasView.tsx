import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, TransformControls } from '@react-three/drei';
import { useAmigorumiStore } from '../../store/useAmigorumiStore';

export default function CanvasView() {
    const { sceneObjects, selectedObjectIds, toggleSelection, clearSelection, updateObject, transformMode } = useAmigorumiStore();

    return (
        <div className="w-full h-full bg-white">
            <Canvas
                camera={{ position: [5, 5, 5], fov: 50 }}
                shadows
                onPointerMissed={() => clearSelection()}
            >
                {/* Environment Settings */}
                <ambientLight intensity={0.5} />
                <directionalLight
                    position={[10, 10, 5]}
                    intensity={1.2}
                    castShadow
                    shadow-mapSize-width={2048}
                    shadow-mapSize-height={2048}
                />

                {/* Helpers */}
                <Grid
                    infiniteGrid
                    fadeDistance={30}
                    sectionColor="#e5e5e5"
                    cellColor="#f5f5f5"
                    position={[0, -0.01, 0]}
                />

                {/* Controls - OrbitControls disabled when TransformControls is active */}
                <OrbitControls makeDefault />

                {/* Render Scene Objects */}
                {sceneObjects.map((obj) => {
                    const isSelected = selectedObjectIds.includes(obj.id);
                    // For now, only show transform handles if it's the ONLY selected object
                    const showControls = isSelected && selectedObjectIds.length === 1;

                    const meshContent = (
                        <mesh
                            key={obj.id}
                            position={showControls ? undefined : obj.position}
                            rotation={showControls ? undefined : obj.rotation}
                            scale={showControls ? undefined : obj.scale}
                            castShadow
                            receiveShadow
                            onClick={(e) => {
                                e.stopPropagation();
                                toggleSelection(obj.id, e.shiftKey || e.ctrlKey || e.metaKey);
                            }}
                        >
                            {obj.type === 'sphere' && <sphereGeometry args={[0.5, 32, 32]} />}
                            {obj.type === 'halfSphere' && <sphereGeometry args={[0.5, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />}
                            {obj.type === 'cylinder' && <cylinderGeometry args={[0.5, 0.5, 1, 32]} />}
                            {obj.type === 'cone' && <coneGeometry args={[0.5, 1, 32]} />}
                            {obj.type === 'cube' && <boxGeometry args={[1, 1, 1]} />}
                            {obj.type === 'torus' && <torusGeometry args={[0.35, 0.15, 16, 32]} />}
                            {obj.type === 'capsule' && <capsuleGeometry args={[0.3, 0.6, 16, 32]} />}
                            {obj.type === 'merged' && obj.geometry && <primitive object={obj.geometry} attach="geometry" />}
                            <meshStandardMaterial
                                color={isSelected ? "#ff4d00" : "#fca311"}
                                roughness={0.5}
                                metalness={0.1}
                            />
                        </mesh>
                    );

                    if (showControls) {
                        return (
                            <TransformControls
                                key={obj.id}
                                position={obj.position}
                                rotation={obj.rotation}
                                scale={obj.scale}
                                mode={transformMode}
                                onMouseUp={(e) => {
                                    // Update store when user releases the mouse
                                    const target = e?.target as any;
                                    if (target && target.object) {
                                        const { position, rotation, scale } = target.object;
                                        updateObject(obj.id, {
                                            position: [position.x, position.y, position.z],
                                            rotation: [rotation.x, rotation.y, rotation.z],
                                            scale: [scale.x, scale.y, scale.z],
                                        });
                                    }
                                }}
                            >
                                {meshContent}
                            </TransformControls>
                        );
                    }

                    return meshContent;
                })}
            </Canvas>
        </div>
    );
}
