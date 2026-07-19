import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type Product = Database["public"]["Tables"]["products"]["Row"];

export function InventoryPage() {
  const { salonId } = useDashboard();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showSale, setShowSale] = useState(false);
  const [form, setForm] = useState({ name: "", name_ar: "", price: 0, stock: 0, image_url: "" });
  const [cart, setCart] = useState<{ id: string, name: string, price: number, qty: number }[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [salonId]);

  const fetchProducts = async () => {
    if (!salonId) return;
    const { data } = await supabase.from("products").select("*").eq("salon_id", salonId).order("created_at", { ascending: false });
    setProducts(data ?? []);
    setLoading(false);
  };

  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { id: product.id, name: product.name_ar || product.name, price: product.price, qty: 1 }];
    });
  };

  const completeSale = async () => {
    if (!salonId || cart.length === 0) return;
    setSaving(true);
    const total = cart.reduce((acc, item) => acc + (item.price * item.qty), 0);
    
    // 1. Create Sale Record
    const { data: sale } = await supabase.from("sales").insert([{
      salon_id: salonId,
      items: cart,
      total_amount: total,
      payment_method: "cash"
    }]).select().single();

    // 2. Update Stock
    for (const item of cart) {
      const product = products.find(p => p.id === item.id);
      if (product) {
        await supabase.from("products").update({ stock: product.stock - item.qty }).eq("id", item.id);
      }
    }

    setCart([]);
    setShowSale(false);
    setSaving(false);
    fetchProducts();
    alert("تم إتمام البيع بنجاح! 🎉");
  };

  const addProduct = async () => {
    if (!salonId || !form.name) return;
    setSaving(true);
    await supabase.from("products").insert([{ 
      ...form, 
      salon_id: salonId,
      photo_url: form.image_url || null // Map to existing photo_url or use the new one if we decide to rename
    }]);
    setForm({ name: "", name_ar: "", price: 0, stock: 0, image_url: "" });
    setShowAdd(false);
    setSaving(false);
    fetchProducts();
  };

  const deleteProduct = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
    await supabase.from("products").delete().eq("id", id);
    fetchProducts();
  };

  return (
    <DashboardShell>
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
          <div>
            <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>🛍️ المتجر والمخزون</h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>إدارة منتجات العناية والمبيعات</p>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={() => setShowSale(true)}
              style={{
                padding: "10px 20px", borderRadius: "12px", cursor: "pointer",
                background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.3)",
                color: "#4ade80", fontWeight: 700, fontSize: "0.88rem",
              }}
            >
              🛒 عملية بيع
            </button>
            <button
              onClick={() => setShowAdd(true)}
              style={{
                padding: "10px 20px", borderRadius: "12px", cursor: "pointer",
                background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
                border: "none", color: "#1A1A24", fontWeight: 700, fontSize: "0.88rem",
              }}
            >
              + إضافة منتج
            </button>
        </div>
      </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "32px" }}>
          <div className="glass-card" style={{ padding: "16px", background: "rgba(255,255,255,0.03)" }}>
            <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "4px" }}>إجمالي المنتجات</div>
            <div style={{ fontSize: "1.2rem", fontWeight: 800 }}>{products.length}</div>
          </div>
          <div className="glass-card" style={{ padding: "16px", background: "rgba(248,113,113,0.05)", border: "1px solid rgba(248,113,113,0.2)" }}>
            <div style={{ fontSize: "0.75rem", color: "#f87171", marginBottom: "4px" }}>تنبيه: مخزون منخفض</div>
            <div style={{ fontSize: "1.2rem", fontWeight: 800, color: "#f87171" }}>
              {products.filter(p => p.stock < 5).length} منتجات
            </div>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>جاري تحميل المنتجات...</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "20px" }}>
            {products.map(product => (
              <motion.div key={product.id} layout className="glass-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ width: "100%", height: "140px", borderRadius: "10px", overflow: "hidden", background: "rgba(255,255,255,0.02)" }}>
                  {product.photo_url || product.image_url ? (
                    <img src={product.photo_url || product.image_url || ""} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  ) : (
                    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2.5rem", opacity: 0.5 }}>🛍️</div>
                  )}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <h3 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--gold)" }}>{product.name_ar || product.name}</h3>
                    <p style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{product.name}</p>
                  </div>
                  <button onClick={() => deleteProduct(product.id)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.1rem" }}>🗑️</button>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "8px", background: "rgba(255,255,255,0.03)", padding: "8px 12px", borderRadius: "10px" }}>
                  <div>
                    <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>السعر</div>
                    <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{product.price} د.ج</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>المخزون</div>
                    <div style={{ fontWeight: 700, color: product.stock < 5 ? "#f87171" : "#4ade80" }}>{product.stock} قطع</div>
                  </div>
                </div>
                <button
                  onClick={() => addToCart(product)}
                  disabled={product.stock <= 0}
                  style={{
                    marginTop: "8px", padding: "8px", borderRadius: "8px", cursor: "pointer",
                    background: "rgba(201,152,42,0.1)", border: "1px solid rgba(201,152,42,0.2)",
                    color: "var(--gold)", fontSize: "0.8rem", fontWeight: 600,
                  }}
                >
                  {product.stock <= 0 ? "نفذ المخزون" : "🛒 إضافة للسلة"}
                </button>
              </motion.div>
            ))}
          </div>
        )}

        <AnimatePresence>
          {showSale && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "20px" }}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card" style={{ width: "100%", maxWidth: "500px", padding: "24px", maxHeight: "80vh", overflowY: "auto" }}>
                <h2 style={{ fontWeight: 800, marginBottom: "20px" }}>🛒 السلة وعملية البيع</h2>
                
                {cart.length === 0 ? (
                  <p style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>السلة فارغة. اختر منتجات من الخلف.</p>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "20px" }}>
                    {cart.map(item => (
                      <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "rgba(255,255,255,0.03)", padding: "10px", borderRadius: "10px" }}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{item.name}</div>
                          <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{item.price} د.ج × {item.qty}</div>
                        </div>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <button onClick={() => setCart(prev => prev.map(i => i.id === item.id ? { ...i, qty: Math.max(0, i.qty - 1) } : i).filter(i => i.qty > 0))} style={{ width: 24, height: 24, borderRadius: "6px", background: "rgba(255,255,255,0.1)", border: "none", color: "white", cursor: "pointer" }}>-</button>
                          <span>{item.qty}</span>
                          <button onClick={() => setCart(prev => prev.map(i => i.id === item.id ? { ...i, qty: i.qty + 1 } : i))} style={{ width: 24, height: 24, borderRadius: "6px", background: "rgba(255,255,255,0.1)", border: "none", color: "white", cursor: "pointer" }}>+</button>
                        </div>
                      </div>
                    ))}
                    <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "12px", marginTop: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ fontWeight: 700 }}>الإجمالي</span>
                      <span style={{ fontSize: "1.2rem", fontWeight: 900, color: "var(--gold)" }}>
                        {cart.reduce((acc, item) => acc + (item.price * item.qty), 0)} د.ج
                      </span>
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", gap: "10px" }}>
                  <button onClick={completeSale} disabled={saving || cart.length === 0} style={{ flex: 1, padding: "12px", borderRadius: "10px", background: "var(--gold)", color: "black", fontWeight: 700, border: "none", cursor: "pointer" }}>{saving ? "جاري..." : "تأكيد البيع"}</button>
                  <button onClick={() => setShowSale(false)} style={{ flex: 1, padding: "12px", borderRadius: "10px", background: "rgba(255,255,255,0.1)", color: "white", border: "none", cursor: "pointer" }}>إغلاق</button>
                </div>
              </motion.div>
            </div>
          )}

          {showAdd && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "20px" }}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card" style={{ width: "100%", maxWidth: "400px", padding: "24px" }}>
                <h2 style={{ fontWeight: 800, marginBottom: "20px" }}>📦 إضافة منتج جديد</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>اسم المنتج (بالعربية)</label>
                    <input value={form.name_ar} onChange={e => setForm({ ...form, name_ar: e.target.value })} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>رابط صورة المنتج (اختياري)</label>
                    <input value={form.image_url} onChange={e => setForm({ ...form, image_url: e.target.value })} placeholder="https://..." style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>السعر</label>
                      <input type="number" value={form.price} onChange={e => setForm({ ...form, price: parseInt(e.target.value) || 0 })} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>الكمية</label>
                      <input type="number" value={form.stock} onChange={e => setForm({ ...form, stock: parseInt(e.target.value) || 0 })} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                    <button onClick={addProduct} disabled={saving} style={{ flex: 1, padding: "12px", borderRadius: "10px", background: "var(--gold)", color: "black", fontWeight: 700, border: "none", cursor: "pointer" }}>{saving ? "حفظ..." : "حفظ المنتج"}</button>
                    <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: "12px", borderRadius: "10px", background: "rgba(255,255,255,0.1)", color: "white", border: "none", cursor: "pointer" }}>إلغاء</button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardShell>
  );
}
