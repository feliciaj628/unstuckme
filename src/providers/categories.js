import { createContext, useContext } from "react";

export const CATEGORIES_KEY = "categories";
export const DEFAULT_CATEGORIES = ["Work", "Health", "Home", "Personal"];

export const CategoriesContext = createContext(null);

export function useCategories() {
  return useContext(CategoriesContext);
}
