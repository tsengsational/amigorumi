import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid } from '@react-three/drei';
// import { useAmigorumiStore } from '../../store/useAmigorumiStore';

export default function CanvasView() {
    // const { sceneObjects } = useAmigorumiStore();

    return (
        <div className="w-full h-full bg-white">
            <Canvas camera={{ position: [5, 5, 5], fov: 50 }} shadows>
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
                <OrbitControls makeDefault />

                {/* Scene Objects (To be populated later) */}
            </Canvas>
        </div>
    );
}
