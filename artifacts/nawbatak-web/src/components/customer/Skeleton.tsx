import { motion } from "framer-motion";

export function Skeleton({ width = "100%", height = "16px", borderRadius = "8px", style = {} }: {
  width?: string | number;
  height?: string | number;
  borderRadius?: string;
  style?: React.CSSProperties;
}) {
  return (
    <motion.div
      animate={{ opacity: [0.4, 0.7, 0.4] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
      style={{
        width, height, borderRadius,
        background: "rgba(255,255,255,0.08)",
        ...style,
      }}
    />
  );
}

export function SalonCardSkeleton() {
  return (
    <div className="glass-card" style={{ padding: "0", overflow: "hidden", borderRadius: "16px" }}>
      <Skeleton height="160px" borderRadius="0" />
      <div style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "8px" }}>
        <Skeleton height="20px" width="70%" />
        <Skeleton height="14px" width="50%" />
        <Skeleton height="14px" width="40%" />
      </div>
    </div>
  );
}
