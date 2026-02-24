import CanvasView from './components/3D/CanvasView';
import Sidebar from './components/UI/Sidebar';

function App() {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-stone-50">
      {/* Left Sidebar (25vw) */}
      <div className="w-1/4 h-full border-r border-stone-200 bg-stone-50 flex flex-col z-10 shadow-sm relative">
        <Sidebar />
      </div>

      {/* Right Main Area (75vw) */}
      <div className="w-3/4 h-full relative bg-white">
        <CanvasView />
      </div>
    </div>
  );
}

export default App;
