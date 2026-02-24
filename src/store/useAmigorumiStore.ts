import { create } from 'zustand';
import {
  BufferGeometry, SphereGeometry, CylinderGeometry, ConeGeometry,
  BoxGeometry, TorusGeometry, CapsuleGeometry, CircleGeometry,
  LatheGeometry,
  Matrix4, Quaternion, Vector3, Vector2, Euler
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { unionObjects } from '../utils/booleanEngine';

export type PrimitiveType = 'sphere' | 'halfSphere' | 'cylinder' | 'cone' | 'cube' | 'torus' | 'capsule' | 'egg' | 'teardrop' | 'merged';
export type TransformMode = 'translate' | 'rotate' | 'scale';

export interface SceneObject {
  id: string;
  type: PrimitiveType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  geometry?: BufferGeometry;
}

export type SnapDirection = 'top' | 'bottom' | 'left' | 'right' | 'front' | 'behind';

interface AmigorumiStore {
  sceneObjects: SceneObject[];
  selectedObjectIds: string[];
  generatedPattern: string;
  transformMode: TransformMode;
  snapEnabled: boolean;

  // Actions
  addObject: (obj: SceneObject) => void;
  updateObject: (id: string, updates: Partial<SceneObject>) => void;
  removeObject: (id: string) => void;
  toggleSelection: (id: string, multi: boolean) => void;
  clearSelection: () => void;
  setGeneratedPattern: (pattern: string) => void;
  setTransformMode: (mode: TransformMode) => void;
  toggleSnap: () => void;
  snapTo: (direction: SnapDirection) => void;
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
    const dome = new SphereGeometry(0.5, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    const cap = new CircleGeometry(0.5, 32);
    cap.rotateX(Math.PI / 2); // face downward to close the bottom
    geom = mergeGeometries([dome, cap])!;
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
  } else if (obj.type === 'egg') {
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const angle = t * Math.PI;
      const x = Math.sin(angle) * (0.5 + 0.1 * Math.cos(angle)); // Egg shape factor
      const y = -Math.cos(angle) * 0.7;
      points.push(new Vector2(x, y));
    }
    geom = new LatheGeometry(points, 32);
  } else if (obj.type === 'teardrop') {
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const angle = t * Math.PI;
      const s = Math.sin(angle);
      const x = s * Math.pow(Math.cos(angle / 2), 3) * 0.6; // Teardrop curve
      const y = -Math.cos(angle) * 0.8;
      points.push(new Vector2(x, y));
    }
    geom = new LatheGeometry(points, 32);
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

// Returns the half-extents [hx, hy, hz] for a primitive at scale [1,1,1]
function getHalfExtents(type: PrimitiveType): [number, number, number] {
  switch (type) {
    case 'sphere': return [0.5, 0.5, 0.5];
    case 'halfSphere': return [0.5, 0.5, 0.5];
    case 'cylinder': return [0.5, 0.5, 0.5];
    case 'cone': return [0.5, 0.5, 0.5];
    case 'cube': return [0.5, 0.5, 0.5];
    case 'torus': return [0.5, 0.15, 0.5];
    case 'capsule': return [0.3, 0.6, 0.3];
    case 'egg': return [0.4, 0.7, 0.4];
    case 'teardrop': return [0.3, 0.8, 0.3];
    default: return [0.5, 0.5, 0.5];
  }
}

export const useAmigorumiStore = create<AmigorumiStore>((set, get) => ({
  sceneObjects: [],
  selectedObjectIds: [],
  generatedPattern: '',
  transformMode: 'translate',
  snapEnabled: true,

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

  toggleSnap: () => set((state) => ({ snapEnabled: !state.snapEnabled })),

  // Quick-attach: positions the FIRST selected object relative to the SECOND
  // If only one is selected, it snaps relative to the nearest unselected object.
  snapTo: (direction) => {
    const { sceneObjects, selectedObjectIds } = get();
    if (selectedObjectIds.length < 1) return;

    // "Moving" object is the last selected
    const movingId = selectedObjectIds[selectedObjectIds.length - 1];
    const moving = sceneObjects.find(o => o.id === movingId);
    if (!moving) return;

    // "Anchor" is the first selected (if 2+), otherwise the first unselected object
    let anchor: SceneObject | undefined;
    if (selectedObjectIds.length >= 2) {
      anchor = sceneObjects.find(o => o.id === selectedObjectIds[0]);
    } else {
      anchor = sceneObjects.find(o => o.id !== movingId);
    }
    if (!anchor) return;

    const aExt = getHalfExtents(anchor.type).map((v, i) => v * anchor!.scale[i]) as [number, number, number];
    const mExt = getHalfExtents(moving.type).map((v, i) => v * moving.scale[i]) as [number, number, number];

    const newPos: [number, number, number] = [...anchor.position];

    switch (direction) {
      case 'top': newPos[1] = anchor.position[1] + aExt[1] + mExt[1]; break;
      case 'bottom': newPos[1] = anchor.position[1] - aExt[1] - mExt[1]; break;
      case 'left': newPos[0] = anchor.position[0] - aExt[0] - mExt[0]; break;
      case 'right': newPos[0] = anchor.position[0] + aExt[0] + mExt[0]; break;
      case 'front': newPos[2] = anchor.position[2] + aExt[2] + mExt[2]; break;
      case 'behind': newPos[2] = anchor.position[2] - aExt[2] - mExt[2]; break;
    }

    set((state) => ({
      sceneObjects: state.sceneObjects.map(o =>
        o.id === movingId ? { ...o, position: newPos } : o
      )
    }));
  },

  clearScene: () => set({ sceneObjects: [], selectedObjectIds: [], generatedPattern: '', transformMode: 'translate', snapEnabled: true }),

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
