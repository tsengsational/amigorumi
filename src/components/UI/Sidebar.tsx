import { useAmigorumiStore } from '../../store/useAmigorumiStore';

export default function Sidebar() {
    const { clearScene } = useAmigorumiStore();

    return (
        <div className="flex flex-col h-full bg-stone-50 overflow-y-auto">
            <div className="p-6 border-b border-stone-200">
                <h1 className="text-2xl font-bold tracking-tight text-stone-800">Amigorumi</h1>
                <p className="text-sm text-stone-500 mt-1">CAD for Crochet</p>
            </div>

            <div className="flex-1 p-6 flex flex-col gap-6">
                {/* Placeholder Controls */}
                <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wider">Primitives</h2>
                    <div className="grid grid-cols-3 gap-2">
                        <button className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors">Sphere</button>
                        <button className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors">Cyl</button>
                        <button className="px-3 py-2 bg-white border border-stone-200 rounded-md text-sm font-medium hover:border-orange-400 hover:text-orange-600 transition-colors">Cone</button>
                    </div>
                </div>

                <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wider">Operations</h2>
                    <button className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-medium rounded-md shadow-sm transition-colors cursor-not-allowed opacity-50 flex justify-center items-center">
                        Merge Shapes
                    </button>

                    <button
                        onClick={clearScene}
                        className="w-full py-2 bg-white border border-stone-200 text-stone-600 hover:bg-stone-100 font-medium rounded-md transition-colors"
                    >
                        Clear Scene
                    </button>
                </div>
            </div>

            <div className="h-1/3 border-t border-stone-200 bg-white p-4 flex flex-col">
                <h2 className="text-sm font-semibold text-stone-700 uppercase tracking-wider mb-2">Pattern Output</h2>
                <div className="flex-1 bg-stone-50 border border-stone-200 rounded-md p-3 font-mono text-sm overflow-y-auto text-stone-600">
                    Pattern will appear here...
                </div>
            </div>
        </div>
    );
}
