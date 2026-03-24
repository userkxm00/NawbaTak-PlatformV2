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

export function LoadingScreen({ onComplete }: { onComplete: () => void }) {
  const [visible, setVisible] = useState(!hasVisited());

  useEffect(() => {
    if (!visible) {
      onComplete();
      return;
    }
    markVisited();
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onComplete, 600);
    }, 2200);
    return () => clearTimeout(timer);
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
            <ScissorsSVG />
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

function ScissorsSVG() {
  return (
    <motion.svg
      width="80"
      height="80"
      viewBox="0 0 80 80"
      fill="none"
      animate={{ rotate: [0, 15, -15, 0] }}
      transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
    >
      <defs>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F0C060" />
          <stop offset="50%" stopColor="#C9982A" />
          <stop offset="100%" stopColor="#8B6914" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="38" stroke="url(#goldGrad)" strokeWidth="1.5" opacity="0.3" />
      <g transform="translate(20, 15)">
        <circle cx="8" cy="8" r="6" stroke="url(#goldGrad)" strokeWidth="2" fill="none" />
        <circle cx="32" cy="8" r="6" stroke="url(#goldGrad)" strokeWidth="2" fill="none" />
        <line x1="12" y1="12" x2="28" y2="28" stroke="url(#goldGrad)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="28" y1="12" x2="12" y2="28" stroke="url(#goldGrad)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="12" y1="12" x2="6" y2="38" stroke="url(#goldGrad)" strokeWidth="2" strokeLinecap="round" />
        <line x1="28" y1="12" x2="34" y2="38" stroke="url(#goldGrad)" strokeWidth="2" strokeLinecap="round" />
      </g>
    </motion.svg>
  );
}
