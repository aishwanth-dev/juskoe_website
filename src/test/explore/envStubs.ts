/**
 * Browser APIs that jsdom does not have but framer-motion (`whileInView`) and the scroll-driven sections use.
 * Import for side effects only: `import "./envStubs";`
 */
class Observer {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
}
const g = globalThis as Record<string, unknown>;
g.IntersectionObserver ??= Observer;
g.ResizeObserver ??= Observer;
(Element.prototype as unknown as Record<string, unknown>).scrollIntoView ??= () => {};
