(function () {
  "use strict";

  if (!window.supabase || !window.supabase.createClient) {
    console.error(
      "Supabase SDK not loaded. Add the @supabase/supabase-js script."
    );
    return;
  }

  const SUPABASE_URL = window.SUPABASE_URL || "";
  const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || "";

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.error(
      "Supabase keys are missing. Set window.SUPABASE_URL and window.SUPABASE_ANON_KEY before loading this file."
    );
    return;
  }

  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    }
  );
})();
