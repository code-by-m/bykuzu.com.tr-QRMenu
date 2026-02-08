(function () {
  "use strict";

  const DATA_VERSION = "2.0.0";
  const VERSION_KEY = "__MENU_DATA_VERSION__";
  const CACHE_KEY = "gourmet_data";

  try {
    const current = localStorage.getItem(VERSION_KEY);
    if (current !== DATA_VERSION) {
      Object.keys(localStorage).forEach((key) => {
        if (
          key.startsWith("menu") ||
          key.startsWith("product") ||
          key.startsWith("category") ||
          key === CACHE_KEY
        ) {
          localStorage.removeItem(key);
        }
      });
      localStorage.setItem(VERSION_KEY, DATA_VERSION);
    }
  } catch (err) {
    console.warn("[DATA] localStorage error", err);
  }
})();

const DataService = {
  data: {
    settings: {
      siteTitle: { tr: "Restaurant Menu", en: "Restaurant Menu" },
      defaultLanguage: "tr",
      defaultTheme: "system",
      currency: "TL",
      themeToggleAllowed: true,
      googleAnalyticsId: "",
      plausibleSite: "",
      plausibleSharedLink: "",
      maintenanceMode: false,
      maintenanceMessage: "",
      faviconUrl: "",
    },
    theme: {
      light: {
        "--bg-color": "#f9f8f4",
        "--text-color": "#2b2b2b",
        "--card-bg": "#ffffff",
        "--accent-color": "#c5a059",
      },
      dark: {
        "--bg-color": "#121212",
        "--text-color": "#e0e0e0",
        "--card-bg": "#1e1e1e",
        "--accent-color": "#c5a059",
      },
    },
    translations: {
      welcomeTitle: { tr: "Welcome", en: "Welcome" },
      welcomeSubtitle: { tr: "" , en: "" },
      splashText: {
        tr: "Please select a language",
        en: "Please select a language",
      },
      btnSelect: { tr: "Select", en: "Select" },
    },
    categories: [],
    products: [],
    branches: [],
    sections: {
      header: true,
      hero: true,
      menu: true,
    },
    hero: {
      backgroundImage: "",
      title: { tr: "Welcome", en: "Welcome" },
      subtitle: { tr: "", en: "" },
      status: "active",
    },
    footer: {
      isActive: true,
      brandName: "",
      socials: [],
      reviewLink: "",
      address: { tr: "", en: "" },
      copyright: { tr: "", en: "" },
    },
    company: {
      name: { tr: "", en: "" },
      logoText: { tr: "", en: "" },
    },
  },

  async init() {
    const cached = localStorage.getItem("gourmet_data");
    if (cached) {
      try {
        this.data = JSON.parse(cached);
      } catch (err) {
        console.warn("[DATA] Cache parse failed", err);
      }
    }

    await this.refreshFromSupabase();
  },

  async refreshFromSupabase() {
    if (!window.supabaseClient) {
      console.warn("[DATA] Supabase client not ready");
      return;
    }

    try {
      const branchesRes = await window.supabaseClient
        .from("branches")
        .select("id, name, sort_order, is_active")
        .order("sort_order", { ascending: true });

      if (branchesRes.error) throw branchesRes.error;

      this.data.branches = (branchesRes.data || []).map((row) => ({
        id: row.id,
        name: row.name,
        order: row.sort_order || 0,
        isActive: !!row.is_active,
      }));

      const configuredBranchId =
        document.body?.dataset?.branch || window.BRANCH_ID;
      const host = (window.location.hostname || "").toLowerCase();
      const hostBranchMap = {
        "beykoz.bykuzu.com.tr": "beykoz",
        "basaksehir.bykuzu.com.tr": "basaksehir",
      };
      const hostBranchId =
        hostBranchMap[host] ||
        (host.includes("basaksehir") ? "basaksehir" : null) ||
        (host.includes("beykoz") ? "beykoz" : null);
      const storedBranchId = localStorage.getItem("gourmet_branch");
      const isAdmin = (window.location.pathname || "").includes("/admin");
      let branchId = isAdmin
        ? storedBranchId || configuredBranchId || hostBranchId
        : hostBranchId || configuredBranchId || storedBranchId;
      if (!branchId && this.data.branches.length) {
        const activeBranch = this.data.branches.find((b) => b.isActive);
        branchId = activeBranch ? activeBranch.id : this.data.branches[0].id;
      }
      if (!branchId) {
        branchId = "beykoz";
      }

      const configRes = await window.supabaseClient
        .from("site_config")
        .select("settings, theme, translations, sections, footer, company, hero")
        .eq("branch_id", branchId)
        .maybeSingle();

      const categoriesRes = await window.supabaseClient
        .from("categories")
        .select("id, name, icon, sort_order")
        .eq("branch_id", branchId)
        .order("sort_order", { ascending: true });

      const productsRes = await window.supabaseClient
        .from("products")
        .select(
          "id, category_id, price, name, description, long_description, tags, image, image_note, serving_unit, serving_value, status, sort_order"
        )
        .eq("branch_id", branchId)
        .order("sort_order", { ascending: true });

      if (configRes.error && configRes.status !== 406) throw configRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      if (productsRes.error) throw productsRes.error;

      const config = configRes.data || {};

      this.data.settings = config.settings || this.data.settings;
      this.data.theme = config.theme || this.data.theme;
      this.data.translations = config.translations || this.data.translations;
      this.data.sections = config.sections || this.data.sections;
      this.data.footer = config.footer || this.data.footer;
      this.data.company = config.company || this.data.company;
      this.data.hero = config.hero || this.data.hero;

      this.data.categories = (categoriesRes.data || []).map((row) => ({
        id: row.id,
        name: row.name,
        icon: row.icon,
        order: row.sort_order || 0,
      }));

      this.data.products = (productsRes.data || []).map((row) => ({
        id: row.id,
        categoryId: row.category_id,
        price: row.price,
        name: row.name,
        description: row.description,
        longDescription: row.long_description,
        tags: row.tags,
        image: row.image,
        imageNote: row.image_note,
        servingUnit: row.serving_unit || null,
        servingValue: row.serving_value ?? null,
        status: row.status,
        order: row.sort_order || 0,
      }));

      this.data.activeBranchId = branchId;
      localStorage.setItem("gourmet_data", JSON.stringify(this.data));
    } catch (err) {
      console.warn("[DATA] Supabase load failed", err);
    }
  },

  async saveSiteConfig(config, branchId) {
    if (!window.supabaseClient) return { success: false };

    const payload = {
      branch_id: branchId || this.data.activeBranchId || "beykoz",
      settings: config.settings,
      theme: config.theme,
      translations: config.translations,
      sections: config.sections,
      footer: config.footer,
      company: config.company,
      hero: config.hero,
    };

    const { error } = await window.supabaseClient
      .from("site_config")
      .upsert(payload, { onConflict: "branch_id" });

    if (error) return { success: false, message: error.message };

    this.data = { ...this.data, ...config };
    localStorage.setItem("gourmet_data", JSON.stringify(this.data));
    return { success: true };
  },

  async fetchProfiles() {
    if (!window.supabaseClient) return { success: false };

    const { data, error } = await window.supabaseClient
      .from("profiles")
      .select("id, username, display_name, role")
      .order("username", { ascending: true });

    if (error) return { success: false, message: error.message };
    return { success: true, data: data || [] };
  },

  async updateProfileRole(id, role) {
    if (!window.supabaseClient) return { success: false };

    const { error } = await window.supabaseClient
      .from("profiles")
      .update({ role })
      .eq("id", id);

    if (error) return { success: false, message: error.message };
    return { success: true };
  },


  async fetchLogs() {
    if (!window.supabaseClient) return { success: false };

    const { data, error } = await window.supabaseClient
      .from("logs")
      .select("timestamp, username, role, action, detail")
      .order("timestamp", { ascending: false })
      .limit(200);

    if (error) return { success: false, message: error.message };
    return { success: true, data: data || [] };
  },

  async upsertCategory(category) {
    if (!window.supabaseClient) return { success: false };

    const payload = {
      id: category.id,
      branch_id: this.data.activeBranchId || "beykoz",
      name: category.name,
      icon: category.icon,
      sort_order: category.order || 0,
    };

    const { error } = await window.supabaseClient
      .from("categories")
      .upsert(payload, { onConflict: "id" });

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  async deleteCategory(id) {
    if (!window.supabaseClient) return { success: false };

    const { error } = await window.supabaseClient
      .from("categories")
      .delete()
      .eq("id", id);

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  async upsertProduct(product) {
    if (!window.supabaseClient) return { success: false };

    const payload = {
      id: product.id,
      branch_id: this.data.activeBranchId || "beykoz",
      category_id: product.categoryId,
      price: product.price,
      name: product.name,
      description: product.description,
      long_description: product.longDescription,
      tags: product.tags,
      image: product.image,
      image_note: product.imageNote || null,
      serving_unit: product.servingUnit || null,
      serving_value: product.servingValue ?? null,
      status: product.status,
      sort_order: product.order || 0,
    };

    const { error } = await window.supabaseClient
      .from("products")
      .upsert(payload, { onConflict: "id" });

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  async deleteProduct(id) {
    if (!window.supabaseClient) return { success: false };

    const { error } = await window.supabaseClient
      .from("products")
      .delete()
      .eq("id", id);

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  async uploadImage(file, folder) {
    if (!window.supabaseClient || !file) return { success: false };

    const bucket = "menu-images";
    const safeName = file.name.replace(/[^a-z0-9.]/gi, "_").toLowerCase();
    const path = `${folder || "uploads"}/${Date.now()}_${safeName}`;

    const { error } = await window.supabaseClient
      .storage
      .from(bucket)
      .upload(path, file, { upsert: true });

    if (error) return { success: false, message: error.message };

    const { data } = window.supabaseClient.storage
      .from(bucket)
      .getPublicUrl(path);

    return { success: true, path, publicUrl: data.publicUrl };
  },

  async upsertBranch(branch) {
    if (!window.supabaseClient) return { success: false };

    const payload = {
      id: branch.id,
      name: branch.name,
      sort_order: branch.order || 0,
      is_active: !!branch.isActive,
    };

    const { error } = await window.supabaseClient
      .from("branches")
      .upsert(payload, { onConflict: "id" });

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  async setActiveBranch(branchId) {
    if (!window.supabaseClient) return { success: false };

    const reset = await window.supabaseClient
      .from("branches")
      .update({ is_active: false })
      .neq("id", branchId);

    if (reset.error) return { success: false, message: reset.error.message };

    const { error } = await window.supabaseClient
      .from("branches")
      .update({ is_active: true })
      .eq("id", branchId);

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  async trackPageview() {
    if (!window.supabaseClient) return { success: false };

    const now = Date.now();
    const lastKey = "gourmet_pageview_ts";
    const last = Number(sessionStorage.getItem(lastKey) || 0);

    if (last && now - last < 30 * 60 * 1000) {
      return { success: true, skipped: true };
    }

    sessionStorage.setItem(lastKey, String(now));

    const payload = {
      path: location.pathname,
      branch_id: this.data.activeBranchId || "beykoz",
      referrer: document.referrer || null,
      user_agent: navigator.userAgent,
      language: navigator.language || null,
    };

    const { error } = await window.supabaseClient
      .from("pageviews")
      .insert(payload);

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  async countPageviews({ since, until, branchId }) {
    if (!window.supabaseClient) return { success: false, count: 0 };

    let query = window.supabaseClient
      .from("pageviews")
      .select("id", { count: "exact", head: true });

    if (branchId) {
      query = query.eq("branch_id", branchId);
    }
    if (since) {
      query = query.gte("created_at", since);
    }
    if (until) {
      query = query.lt("created_at", until);
    }

    const { count, error } = await query;
    if (error) return { success: false, count: 0, message: error.message };
    return { success: true, count: count || 0 };
  },

  getUsers: () => DataService.data.users || [],
  getLogs: () => DataService.data.logs || [],
  getSettings: () => DataService.data.settings,
  getTheme: () => DataService.data.theme,
  getTranslations: () => DataService.data.translations,
  getCategories: () => DataService.data.categories,
  getAllProducts: () => DataService.data.products,
  getBranches: () => DataService.data.branches || [],
  getActiveBranchId: () => DataService.data.activeBranchId,
  getSections: () => DataService.data.sections,
  getCompany: () => DataService.data.company,
  getHero: () => DataService.data.hero,
  getFooter: () => DataService.data.footer,
};

window.DataService = DataService;
