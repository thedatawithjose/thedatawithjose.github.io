import '@testing-library/jest-dom';
import React from 'react';

// Mock Next.js router
import { vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));

// Mock Next.js Image component
vi.mock('next/image', () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => {
    const { src, alt, ...otherProps } = props;
    return React.createElement('img', { src, alt, ...otherProps });
  },
}));

// Mock motion elements without leaking animation props into the DOM.
vi.mock('framer-motion', () => {
  type MotionProps = Record<string, unknown> & { children?: React.ReactNode };
  const components = new Map<string, React.ComponentType<MotionProps>>();
  const motion = new Proxy({}, { get: (_, tag: string) => {
    if (!components.has(tag)) {
      components.set(tag, React.forwardRef<HTMLElement, MotionProps>(function MockMotion(props, ref) {
        const { children, initial, animate, exit, transition, whileHover, whileTap, whileInView, viewport, variants, layout, layoutId, ...rest } = props;
        return React.createElement(tag, { ...rest, ref }, children as React.ReactNode);
      }));
    }
    return components.get(tag);
  }});
  return { m: motion, motion, AnimatePresence: ({children}: { children?: React.ReactNode }) => children, LazyMotion: ({children}: { children?: React.ReactNode }) => children, domAnimation: {} };
});

// Mock IntersectionObserver
vi.stubGlobal('IntersectionObserver', class {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
});

// Mock ResizeObserver
vi.stubGlobal('ResizeObserver', class {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
});

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// Mock fetch
global.fetch = vi.fn();

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  warn: vi.fn(),
  error: vi.fn(),
};