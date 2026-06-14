import { create } from 'zustand';
import type { Recipe, RecipeFormData, ChocolateType } from '@/types/recipe';
import { calculateTemperingTargets } from '@/utils/temperingCalc';
import { mockRecipes } from '@/data/recipes';

interface RecipeState {
  recipes: Recipe[];
  currentRecipeId: string | null;
  loadRecipes: () => void;
  getCurrentRecipe: () => Recipe | null;
  addRecipe: (data: RecipeFormData) => string;
  updateRecipe: (id: string, data: Partial<RecipeFormData>) => void;
  deleteRecipe: (id: string) => void;
  setCurrentRecipe: (id: string | null) => void;
  getRecipesByType: (type: ChocolateType) => Recipe[];
}

export const useRecipeStore = create<RecipeState>((set, get) => ({
  recipes: [],
  currentRecipeId: null,

  loadRecipes: () => {
    set({ recipes: [...mockRecipes] });
  },

  getCurrentRecipe: () => {
    const { recipes, currentRecipeId } = get();
    return recipes.find(r => r.id === currentRecipeId) || null;
  },

  addRecipe: (data) => {
    const id = 'r' + Date.now().toString(36);
    const targets = calculateTemperingTargets(
      data.chocolateType,
      data.cocoaButterContent,
      data.environment
    );
    const newRecipe: Recipe = {
      id,
      name: data.name,
      chocolateType: data.chocolateType,
      cocoaButterContent: data.cocoaButterContent,
      cocoaSolid: data.cocoaSolid,
      milkFat: data.milkFat,
      sugarContent: data.sugarContent,
      lecithin: data.lecithin,
      notes: data.notes,
      environment: data.environment,
      targets,
      batchCount: 0,
      successRate: 0,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    set(s => ({ recipes: [newRecipe, ...s.recipes] }));
    console.log('[RecipeStore] addRecipe:', id, data.name);
    return id;
  },

  updateRecipe: (id, data) => {
    set(s => ({
      recipes: s.recipes.map(r => {
        if (r.id !== id) return r;
        const merged = { ...r, ...data, updatedAt: Date.now() } as Recipe;
        if (data.chocolateType || data.cocoaButterContent || data.environment) {
          merged.targets = calculateTemperingTargets(
            merged.chocolateType,
            merged.cocoaButterContent,
            merged.environment!
          );
        }
        return merged;
      })
    }));
    console.log('[RecipeStore] updateRecipe:', id);
  },

  deleteRecipe: (id) => {
    set(s => ({ recipes: s.recipes.filter(r => r.id !== id) }));
    console.log('[RecipeStore] deleteRecipe:', id);
  },

  setCurrentRecipe: (id) => {
    set({ currentRecipeId: id });
  },

  getRecipesByType: (type) => {
    return get().recipes.filter(r => r.chocolateType === type);
  }
}));
