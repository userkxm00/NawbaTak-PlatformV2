import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const FIRST_VISIT_KEY = "nawbatak_visited";

function hasVisited(): boolean {
  try {
    return !!localStorage.getItem(FIRST_VISIT_KEY);
  } catch {
    return false;
  }
}

function markVisited(): void {
  try {
    localStorage.setItem(FIRST_VISIT_KEY, "1");
  } catch {}
}

const scissorsPath = "M24 20C24 22.2 22.2 24 20 24C17.8 24 16 22.2 16 20C16 17.8 17.8 16 20 16C22.2 16 24 17.8 24 20ZM44 20C44 22.2 42.2 24 40 24C37.8 24 36 22.2 36 20C36 17.8 37.8 16 40 16C42.2 16 44 17.8 44 20ZM23 22L37 38M37 22L23 38M23 22L18 52M37 22L42 52";
const morphPath = "M30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10 30 10 30 10C30 10";

export function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [visible, setVisible] = useState(!hasVisited());
  const [morphing, setMorphing] = useState(false);

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }
    markVisited();

    const morphTimer = setTimeout(() => setMorphing(true), 1600);
    const hideTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(onComplete, 600);
    }, 2200);

    return () => {
      clearTimeout(morphTimer);
      clearTimeout(hideTimer);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          style={{
            position: "fixed",
            inset: 0,
            background: "#0F0F14",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "32px",
          }}
        >
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            <svg width="80" height="80" viewBox="0 0 60 62" fill="none">
              <defs>
                <linearGradient id="goldGradLS" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#F0C060" />
                  <stop offset="50%" stopColor="#C9982A" />
                  <stop offset="100%" stopColor="#8B6914" />
                </linearGradient>
              </defs>
              <circle cx="30" cy="30" r="28" stroke="url(#goldGradLS)" strokeWidth="1.5" opacity="0.3" />
              <motion.path
                d={scissorsPath}
                stroke="url(#goldGradLS)"
                strokeWidth="2"
                strokeLinecap="round"
                fill="none"
                animate={morphing ? {
                  d: morphPath,
                  opacity: 0,
                } : {
                  d: scissorsPath,
                  opacity: 1,
                  rotate: [0, 10, -10, 0],
                }}
                transition={morphing ? { duration: 0.5, ease: "easeIn" } : {
                  rotate: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                }}
                style={{ originX: "30px", originY: "30px" }}
              />
            </svg>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.5 }}
            className="animate-shimmer"
            style={{
              fontSize: "2.5rem",
              fontWeight: 900,
              letterSpacing: "0.05em",
              fontFamily: "Tajawal, Inter, sans-serif",
            }}
          >
            نوبتك
          </motion.div>

          <motion.div
            initial={{ width: 0 }}
            animate={{ width: "200px" }}
            transition={{ delay: 0.6, duration: 1.2, ease: "easeInOut" }}
            style={{
              height: "2px",
              background: "linear-gradient(90deg, transparent, #C9982A, transparent)",
              borderRadius: "1px",
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
