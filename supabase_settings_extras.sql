-- Billing defaults, stock-alert switches and database-backed passcodes.
-- Safe to run more than once.

-- 1. Billing defaults + stock alert switches (edited in Settings)
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bill_default_gst       BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bill_default_tax_mode  TEXT    NOT NULL DEFAULT 'inclusive';
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS bill_default_gst_rate  NUMERIC NOT NULL DEFAULT 5;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS low_stock_alarm        BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS low_stock_sound        BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS low_stock_default_limit  INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.store_settings ADD COLUMN IF NOT EXISTS low_stock_repeat_seconds INTEGER NOT NULL DEFAULT 5;

-- 2. Passcodes. Only hashes are stored, and the table is closed to the public key:
--    the app can only call the two functions below.
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS public.app_passcodes (
  role       TEXT PRIMARY KEY CHECK (role IN ('admin', 'staff')),
  hash       TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.app_passcodes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_passcodes FROM anon, authenticated;

-- Starting passcodes (change them in Settings -> Passcodes right after first sign-in)
INSERT INTO public.app_passcodes (role, hash) VALUES
  ('admin', extensions.crypt('admin123', extensions.gen_salt('bf'))),
  ('staff', extensions.crypt('staff123', extensions.gen_salt('bf')))
ON CONFLICT (role) DO NOTHING;

-- Returns 'admin', 'staff' or NULL for a typed passcode.
CREATE OR REPLACE FUNCTION public.verify_passcode(p_code TEXT)
RETURNS TEXT
LANGUAGE sql SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT role FROM public.app_passcodes
  WHERE hash = extensions.crypt(p_code, hash)
  ORDER BY (role = 'admin') DESC
  LIMIT 1;
$$;

-- Changes the admin or staff passcode; needs the current admin passcode.
CREATE OR REPLACE FUNCTION public.change_passcode(p_target TEXT, p_new TEXT, p_admin_current TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF p_target NOT IN ('admin', 'staff') THEN
    RAISE EXCEPTION 'Unknown role';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.app_passcodes WHERE role = 'admin' AND hash = extensions.crypt(p_admin_current, hash)) THEN
    RAISE EXCEPTION 'Current admin passcode is incorrect';
  END IF;
  IF p_new IS NULL OR length(p_new) < 4 OR p_new ~ '\s' THEN
    RAISE EXCEPTION 'New passcode needs at least 4 characters and no spaces';
  END IF;
  IF p_target = 'staff' AND EXISTS (SELECT 1 FROM public.app_passcodes WHERE role = 'admin' AND hash = extensions.crypt(p_new, hash)) THEN
    RAISE EXCEPTION 'Staff and admin passcodes must be different';
  END IF;
  IF p_target = 'admin' AND EXISTS (SELECT 1 FROM public.app_passcodes WHERE role = 'staff' AND hash = extensions.crypt(p_new, hash)) THEN
    RAISE EXCEPTION 'Staff and admin passcodes must be different';
  END IF;
  INSERT INTO public.app_passcodes (role, hash, updated_at)
  VALUES (p_target, extensions.crypt(p_new, extensions.gen_salt('bf')), NOW())
  ON CONFLICT (role) DO UPDATE SET hash = EXCLUDED.hash, updated_at = NOW();
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_passcode(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.change_passcode(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_passcode(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.change_passcode(TEXT, TEXT, TEXT) TO anon, authenticated;
