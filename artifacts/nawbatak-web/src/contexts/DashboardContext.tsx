import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { supabase } from "../lib/supabase";
import { useAuth } from "./AuthContext";
import type { Database } from "@workspace/types";

type Salon = Database["public"]["Tables"]["salons"]["Row"];
type Barber = Database["public"]["Tables"]["barbers"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface DashboardState {
  salon: Salon | null;
  barber: Barber | null;
  profile: Profile | null;
  salonId: string | null;
  loading: boolean;
  error: string | null;
  refetchSalon: () => Promise<void>;
}

const DashboardContext = createContext<DashboardState>({
  salon: null,
  barber: null,
  profile: null,
  salonId: null,
  loading: true,
  error: null,
  refetchSalon: async () => {},
});

export function DashboardProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [barber, setBarber] = useState<Barber | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();
      setProfile(profileData);

      const { data: barberData } = await supabase
        .from("barbers")
        .select("*")
        .eq("profile_id", user.id)
        .single();

      if (barberData) {
        setBarber(barberData);
        const { data: salonData } = await supabase
          .from("salons")
          .select("*")
          .eq("id", barberData.salon_id)
          .single();
        setSalon(salonData ?? null);
      } else {
        const { data: ownedSalon } = await supabase
          .from("salons")
          .select("*")
          .eq("owner_id", user.id)
          .single();
        setSalon(ownedSalon ?? null);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ في تحميل البيانات");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [user]);

  return (
    <DashboardContext.Provider value={{
      salon,
      barber,
      profile,
      salonId: salon?.id ?? null,
      loading,
      error,
      refetchSalon: fetchData,
    }}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  return useContext(DashboardContext);
}
