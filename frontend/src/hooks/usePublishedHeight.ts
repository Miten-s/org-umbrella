import { useEffect, useRef } from "react";

/** Keeps a CSS variable equal to an element's height, so pages can size themselves around the
 * header and footer whatever those wrap to. */
export const usePublishedHeight = <T extends HTMLElement>(variable: string) => {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () =>
      root.style.setProperty(variable, `${el.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty(variable);
    };
  }, [variable]);
  return ref;
};
