import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { getHomepageMenuCategories } from "../functions/homepage";
import CategoryBar from "./CategoryBar";

const CategoryBarSection = React.memo(() => {
  const location = useLocation();

  const hideCategoryBar = /^\/(?:admin(?:-dashboard)?|add-product|edit-product|404)(?:\/|$)/i.test(location.pathname);

  const [categories, setCategories] = useState([]);
  const [modalState, setModalState] = useState({ isOpen: false, selectedCategory: null });
  const [modalPosition, setModalPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    const CACHE_KEY = "menu_categories_cache_v2";
    const CACHE_MS = 30 * 60 * 1000;

    try {
      const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.items) && cached.items.length > 0 && Date.now() - cached.ts < CACHE_MS) {
        setCategories(cached.items);
      }
    } catch {}

    const ac = new AbortController();
    const load = async () => {
      try {
        const cats = await getHomepageMenuCategories();
        setCategories(cats || []);
        if (Array.isArray(cats) && cats.length > 0) {
          try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items: cats }));
          } catch {}
        }
      } catch (e) {
        if (e?.name !== "AbortError" && e?.name !== "CanceledError") {
          console.error("Error fetching menu categories:", e);
        }
      }
    };
    load();
    return () => ac.abort();
  }, []);

  if (hideCategoryBar) return null;

  return (
    <div className="relative z-30">
      <CategoryBar
        categories={categories}
        modalState={modalState}
        modalPosition={modalPosition}
        setModalPosition={setModalPosition}
        setModalState={setModalState}
      />
    </div>
  );
});

CategoryBarSection.displayName = "CategoryBarSection";

export default CategoryBarSection;
