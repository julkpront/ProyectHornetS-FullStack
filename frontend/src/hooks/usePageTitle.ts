import { useEffect } from "react";

// Pone el título de la pestaña del navegador: solo el nombre de la página ("Mapa")
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
