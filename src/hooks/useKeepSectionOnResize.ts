import { useEffect, type RefObject } from "react";

/**
 * Keeps the visitor on the same section while the window is resized.
 *
 * Section heights depend on the window (and the layout switches at 768px), so
 * the same scrollTop in pixels points at a different section after a resize.
 * Safari does not re-anchor on its own, which made the page jump, for example
 * from Projects to Contact.
 *
 * We remember "section index + how far into that section" on every scroll, and
 * put the scroll position back to that spot while the window changes size.
 * Scroll-snap is switched off during the resize so it cannot fight us, and
 * back on afterwards.
 */
export function useKeepSectionOnResize(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const container = ref.current;
    if (!container) return;

    let anchor = { index: 0, fraction: 0 };
    let resizing = false;
    let frame = 0;
    let timer = 0;

    const sections = () => Array.from(container.children) as HTMLElement[];

    const measure = () => {
      const top = container.scrollTop;
      const list = sections();
      let index = 0;
      for (let i = 0; i < list.length; i++) {
        if (list[i].offsetTop <= top + 1) index = i;
      }
      const el = list[index];
      const fraction = el && el.offsetHeight > 0 ? (top - el.offsetTop) / el.offsetHeight : 0;
      return { index, fraction: Math.min(Math.max(fraction, 0), 1) };
    };

    const restore = () => {
      const el = sections()[anchor.index];
      if (!el) return;
      container.scrollTop = el.offsetTop + anchor.fraction * el.offsetHeight;
    };

    const onScroll = () => {
      if (!resizing) anchor = measure();
    };

    const finish = () => {
      restore();
      container.style.scrollSnapType = "";
      container.style.scrollBehavior = "";
      resizing = false;
      anchor = measure();
    };

    const onResize = () => {
      if (!resizing) {
        resizing = true;
        container.style.scrollSnapType = "none";
        container.style.scrollBehavior = "auto";
      }
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(restore);
      window.clearTimeout(timer);
      timer = window.setTimeout(finish, 150);
    };

    anchor = measure();
    container.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      container.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      container.style.scrollSnapType = "";
      container.style.scrollBehavior = "";
    };
  }, [ref]);
}
