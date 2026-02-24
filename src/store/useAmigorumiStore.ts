import { create } from 'zustand';

export type PrimitiveType = 'sphere' | 'cylinder' | 'cone';

export interface SceneObject {
  id: string;
  type: PrimitiveType;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

interface AmigorumiStore {
  sceneObjects: SceneObject[];
  selectedObjectId: string | null;
  generatedPattern: string;
  
  // Actions
  addObject: (obj: SceneObject) => void;
  updateObject: (id: string, updates: Partial<SceneObject>) => void;
  removeObject: (id: string) => void;
  selectObject: (id: string | null) => void;
  setGeneratedPattern: (pattern: string) => void;
  clearScene: () => void;
}

export const useAmigorumiStore = create<AmigorumiStore>((set) => ({
  sceneObjects: [],
  selectedObjectId: null,
  generatedPattern: '',

  addObject: (obj) => set((state) => ({ 
    sceneObjects: [...state.sceneObjects, obj],
    selectedObjectId: obj.id, 
  })),
  
  updateObject: (id, updates) => set((state) => ({
    sceneObjects: state.sceneObjects.map((obj) => 
      obj.id === id ? { ...obj, ...updates } : obj
    )
  })),

  removeObject: (id) => set((state) => ({
    sceneObjects: state.sceneObjects.filter((obj) => obj.id !== id),
    selectedObjectId: state.selectedObjectId === id ? null : state.selectedObjectId
  })),

  selectObject: (id) => set({ selectedObjectId: id }),
  
  setGeneratedPattern: (pattern) => set({ generatedPattern: pattern }),

  clearScene: () => set({ sceneObjects: [], selectedObjectId: null, generatedPattern: '' }),
}));
