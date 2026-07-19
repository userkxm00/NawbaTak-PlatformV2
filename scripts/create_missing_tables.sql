-- 1. Create Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    salon_id UUID NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    name_ar TEXT,
    price INTEGER NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    photo_url TEXT,
    category TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Sales Table
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    salon_id UUID NOT NULL REFERENCES public.salons(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    items JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_amount INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'cash',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

-- 4. Create RLS Policies for Products
CREATE POLICY "Barbers can manage products of their salon" 
ON public.products
FOR ALL 
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.salons s
        WHERE s.id = products.salon_id AND s.owner_id = auth.uid()
    ) OR EXISTS (
        SELECT 1 FROM public.barbers b
        WHERE b.salon_id = products.salon_id AND b.profile_id = auth.uid()
    )
);

CREATE POLICY "Customers can view salon products"
ON public.products
FOR SELECT
TO authenticated
USING (true);

-- 5. Create RLS Policies for Sales
CREATE POLICY "Barbers can manage sales of their salon"
ON public.sales
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.salons s
        WHERE s.id = sales.salon_id AND s.owner_id = auth.uid()
    ) OR EXISTS (
        SELECT 1 FROM public.barbers b
        WHERE b.salon_id = sales.salon_id AND b.profile_id = auth.uid()
    )
);

-- 6. Grant Permissions
GRANT ALL ON public.products TO authenticated;
GRANT ALL ON public.sales TO authenticated;
GRANT ALL ON public.products TO service_role;
GRANT ALL ON public.sales TO service_role;
