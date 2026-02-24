import { useAmigorumiStore } from '../../store/useAmigorumiStore';

export default function Sidebar() {
    const {
        addObject,
        clearScene,
        selectedObjectIds,
        mergeSelected,
        generatePattern,
        generatedPattern,
        transformMode,
        setTransformMode
    } = useAmigorumiStore();
    const canMerge = selectedObjectIds.length >= 2;
    const hasObjects = selectedObjectIds.length > 0;

    const handleAddPrimitive = (type: 'sphere' | 'halfSphere' | 'cylinder' | 'cone' | 'cube' | 'torus' | 'capsule') => {
        addObject({
            id: crypto.randomUUID(),
            type,
            position: [0, 0.5, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
        });
    };

    return (
        <div className="flex flex-col h-full bg-stone-50 overflow-y-auto">
            <div className="p-6 border-b border-stone-200">
                <h1 className="text-2xl font-bold tracking-tight text-stone-800">Amigorumi</h1>
                <p className="text-sm text-stone-500 mt-1">CAD for Crochet</p>
            </div>

            <div className="flex-1 p-6 flex flex-col gap-6">
                {/* Primitive Controls */}
                <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wider">Primitives</h2>
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            onClick={() => handleAddPrimitive('sphere')}
                            className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors"
                        >
                            Sphere
                        </button>
                        <button
                            onClick={() => handleAddPrimitive('halfSphere')}
                            className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors"
                        >
                            Half Sph
                        </button>
                        <button
                            onClick={() => handleAddPrimitive('cylinder')}
                            className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors"
                        >
                            Cyl
                        </button>
                        <button
                            onClick={() => handleAddPrimitive('cone')}
                            className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors"
                        >
                            Cone
                        </button>
                        <button
                            onClick={() => handleAddPrimitive('cube')}
                            className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors"
                        >
                            Cube
                        </button>
                        <button
                            onClick={() => handleAddPrimitive('torus')}
                            className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors"
                        >
                            Torus
                        </button>
                        <button
                            onClick={() => handleAddPrimitive('capsule')}
                            className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors col-span-3"
                        >
                            Capsule
                        </button>
                    </div>
                </div>

                <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wider">Transform Controls</h2>
                    <div className="flex bg-stone-200 p-0.5 rounded-md">
                        <button
                            onClick={() => setTransformMode('translate')}
                            className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${transformMode === 'translate'
                                ? 'bg-white text-stone-900 shadow-sm'
                                : 'text-stone-600 hover:text-stone-900'
                                }`}
                        >
                            Move
                        </button>
                        <button
                            onClick={() => setTransformMode('rotate')}
                            className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${transformMode === 'rotate'
                                ? 'bg-white text-stone-900 shadow-sm'
                                : 'text-stone-600 hover:text-stone-900'
                                }`}
                        >
                            Rotate
                        </button>
                        <button
                            onClick={() => setTransformMode('scale')}
                            className={`flex-1 py-1.5 text-xs font-medium rounded transition-colors ${transformMode === 'scale'
                                ? 'bg-white text-stone-900 shadow-sm'
                                : 'text-stone-600 hover:text-stone-900'
                                }`}
                        >
                            Scale
                        </button>
                    </div>
                </div>

                <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wider">Operations</h2>
                    <button
                        onClick={mergeSelected}
                        disabled={!canMerge}
                        className={`w-full py-2.5 font-medium rounded-md shadow-sm transition-colors flex justify-center items-center ${canMerge
                            ? 'bg-orange-500 hover:bg-orange-600 text-white cursor-pointer'
                            : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                            }`}
                    >
                        Merge Shapes {canMerge && `(${selectedObjectIds.length})`}
                    </button>

                    <button
                        onClick={generatePattern}
                        disabled={!hasObjects}
                        className={`w-full py-2.5 font-medium rounded-md shadow-sm transition-colors flex justify-center items-center ${hasObjects
                            ? 'bg-green-600 hover:bg-green-700 text-white cursor-pointer'
                            : 'bg-stone-200 text-stone-400 cursor-not-allowed'
                            }`}
                    >
                        Generate Pattern
                    </button>

                    <button
                        onClick={clearScene}
                        className="w-full py-2 bg-white border border-stone-200 text-stone-600 hover:bg-stone-100 font-medium rounded-md transition-colors"
                    >
                        Clear Scene
                    </button>
                </div>
            </div>

            <div className="h-1/2 border-t border-stone-200 bg-white p-4 flex flex-col">
                <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wider mb-2">Pattern Output</h2>
                <div className="flex-1 bg-stone-50 border border-stone-200 rounded-md p-3 font-mono text-sm overflow-y-auto text-stone-600 whitespace-pre-wrap">
                    {generatedPattern || "Pattern will appear here..."}
                </div>
            </div>
        </div>
    );
}
