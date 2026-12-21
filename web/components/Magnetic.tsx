"use client";
import { motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";

/** Child leans a few px toward a mouse pointer and springs home. */
export function Magnetic({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const still = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 220, damping: 18, mass: 0.4 };
  return (
    <motion.span
      className={`inline-flex ${className}`}
      style={{ x: useSpring(x, spring), y: useSpring(y, spring) }}
      onPointerMove={(e) => {
        if (still || e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.18);
        y.set((e.clientY - r.top - r.height / 2) * 0.3);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      {children}
    </motion.span>
  );
}
