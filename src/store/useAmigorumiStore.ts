import { create } from 'zustand';
import { BufferGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, BoxGeometry, TorusGeometry, CapsuleGeometry, Matrix4, Quaternion, Vector3, Euler } from 'three';
import { unionObjects } from '../utils/booleanEngine';

export type PrimitiveType = 'sphere' | 'halfSphere' | 'cylinder' | 'cone' | 'cube' | 'torus' | 'capsule' | 'merged';
export type TransformMode = 'translate' | 'rotate' | 'scale';

export interface SceneObject {
  id: string;
  type: PrimitiveType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  geometry?: BufferGeometry;
}

interface AmigorumiStore {
  sceneObjects: SceneObject[];
  selectedObjectIds: string[];
  generatedPattern: string;
  transformMode: TransformMode;

  // Actions
  addObject: (obj: SceneObject) => void;
  updateObject: (id: string, updates: Partial<SceneObject>) => void;
  removeObject: (id: string) => void;
  toggleSelection: (id: string, multi: boolean) => void;
  clearSelection: () => void;
  setGeneratedPattern: (pattern: string) => void;
  setTransformMode: (mode: TransformMode) => void;
  clearScene: () => void;
  mergeSelected: () => Promise<void>;
  generatePattern: () => Promise<void>;
}

// ... existing imports ...
import { generateCrochetPattern } from '../utils/patternGenerator';

function getObjectGeometry(obj: SceneObject): BufferGeometry | null {
  let geom: BufferGeometry;
  if (obj.type === 'merged' && obj.geometry) {
    geom = obj.geometry.clone();
  } else if (obj.type === 'sphere') {
    geom = new SphereGeometry(0.5, 32, 32);
  } else if (obj.type === 'halfSphere') {
    geom = new SphereGeometry(0.5, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
  } else if (obj.type === 'cylinder') {
    geom = new CylinderGeometry(0.5, 0.5, 1, 32);
  } else if (obj.type === 'cone') {
    geom = new ConeGeometry(0.5, 1, 32);
  } else if (obj.type === 'cube') {
    geom = new BoxGeometry(1, 1, 1);
  } else if (obj.type === 'torus') {
    geom = new TorusGeometry(0.35, 0.15, 16, 32);
  } else if (obj.type === 'capsule') {
    geom = new CapsuleGeometry(0.3, 0.6, 16, 32);
  } else {
    return null;
  }

  const matrix = new Matrix4().compose(
    new Vector3(...obj.position),
    new Quaternion().setFromEuler(new Euler(...obj.rotation)),
    new Vector3(...obj.scale)
  );
  geom.applyMatrix4(matrix);
  return geom;
}

export const useAmigorumiStore = create<AmigorumiStore>((set, get) => ({
  sceneObjects: [],
  selectedObjectIds: [],
  generatedPattern: '',
  transformMode: 'translate',

  addObject: (obj) => set((state) => ({
    sceneObjects: [...state.sceneObjects, obj],
    selectedObjectIds: [obj.id],
  })),

  updateObject: (id, updates) => set((state) => ({
    sceneObjects: state.sceneObjects.map((obj) =>
      obj.id === id ? { ...obj, ...updates } : obj
    )
  })),

  removeObject: (id) => set((state) => ({
    sceneObjects: state.sceneObjects.filter((obj) => obj.id !== id),
    selectedObjectIds: state.selectedObjectIds.filter(sid => sid !== id)
  })),

  toggleSelection: (id, multi) => set((state) => {
    if (multi) {
      const exists = state.selectedObjectIds.includes(id);
      return {
        selectedObjectIds: exists
          ? state.selectedObjectIds.filter(sid => sid !== id)
          : [...state.selectedObjectIds, id]
      };
    }
    return { selectedObjectIds: [id] };
  }),

  clearSelection: () => set({ selectedObjectIds: [] }),

  setGeneratedPattern: (pattern) => set({ generatedPattern: pattern }),

  setTransformMode: (mode) => set({ transformMode: mode }),

  clearScene: () => set({ sceneObjects: [], selectedObjectIds: [], generatedPattern: '', transformMode: 'translate' }),

  mergeSelected: async () => {
    const { sceneObjects, selectedObjectIds } = get();
    if (selectedObjectIds.length < 2) return;

    const selectedObjects = sceneObjects.filter(obj => selectedObjectIds.includes(obj.id));
    const geometries = selectedObjects
      .map(getObjectGeometry)
      .filter((g): g is BufferGeometry => g !== null);

    if (geometries.length < 2) return;

    try {
      const mergedGeom = await unionObjects(geometries);
      if (mergedGeom) {
        const newId = crypto.randomUUID();
        const mergedObject: SceneObject = {
          id: newId,
          type: 'merged',
          position: [0, 0, 0], // Result is already in world space
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          geometry: mergedGeom
        };

        set(state => ({
          sceneObjects: [
            ...state.sceneObjects.filter(obj => !selectedObjectIds.includes(obj.id)),
            mergedObject
          ],
          selectedObjectIds: [newId]
        }));
      }
    } catch (err) {
      console.error('Failed to merge objects:', err);
    }
  },

  generatePattern: async () => {
    const { sceneObjects, selectedObjectIds } = get();

    // Choose which objects to generate pattern for
    const targets = selectedObjectIds.length > 0
      ? sceneObjects.filter(obj => selectedObjectIds.includes(obj.id))
      : sceneObjects;

    if (targets.length === 0) {
      set({ generatedPattern: "No objects in scene to generate pattern for." });
      return;
    }

    try {
      let fullPattern = "# Full Project Crochet Pattern\nGenerated from Amigorumi\n\n";

      for (const obj of targets) {
        const geom = getObjectGeometry(obj);
        if (geom) {
          const pieceName = `${obj.type.charAt(0).toUpperCase() + obj.type.slice(1)} Piece`;
          const piecePattern = await generateCrochetPattern(geom, pieceName);
          fullPattern += piecePattern + "\n---\n\n";
        }
      }

      fullPattern += "### Final Assembly\nSew pieces together as shown in your 3D model.\n\n";
      fullPattern += "**Legend:**\nsc = single crochet\ninc = increase\ndec = decrease\n";

      set({ generatedPattern: fullPattern });
    } catch (err) {
      console.error('Failed to generate pattern:', err);
      set({ generatedPattern: 'Error generating pattern. Check console for details.' });
    }
  }
}));
