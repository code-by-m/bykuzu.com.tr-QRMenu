const AuthService = {
  roles: {
    developer: {
      canManageUsers: true,
      canViewLogs: true,
      canManageProducts: true,
      canManageSettings: true,
    },
    admin: {
      canManageUsers: false,
      canViewLogs: false,
      canManageProducts: true,
      canManageSettings: true,
    },
    productmanager: {
      canManageUsers: false,
      canViewLogs: false,
      canManageProducts: true,
      canManageSettings: false,
    },
  },

  currentUser: null,
  currentProfile: null,

  async init() {
    if (!window.supabaseClient) return;

    const { data } = await window.supabaseClient.auth.getSession();
    this.currentUser = data?.session?.user || null;

    if (this.currentUser) {
      await this.loadProfile();
    }
  },

  async loadProfile() {
    if (!window.supabaseClient || !this.currentUser) return;

    const { data, error } = await window.supabaseClient
      .from("profiles")
      .select("id, role, username, display_name")
      .eq("id", this.currentUser.id)
      .single();

    if (!error) {
      this.currentProfile = data;
    }
  },

  async login(email, password) {
    if (!window.supabaseClient) {
      return { success: false, message: "Supabase client is missing." };
    }

    const { data, error } = await window.supabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { success: false, message: error.message };
    }

    this.currentUser = data.user;
    await this.loadProfile();
    await this.logAction("login", "User signed in");

    return { success: true };
  },

  async logout() {
    if (!window.supabaseClient) return;

    await this.logAction("logout", "User signed out");

    try {
      await window.supabaseClient.auth.signOut();
    } catch (err) {
      console.warn("[AUTH] signOut failed", err);
    }

    try {
      Object.keys(localStorage || {}).forEach((key) => {
        if (key.startsWith("sb-") && key.endsWith("-auth-token")) {
          localStorage.removeItem(key);
        }
      });
    } catch (err) {
      console.warn("[AUTH] localStorage cleanup failed", err);
    }

    try {
      Object.keys(sessionStorage || {}).forEach((key) => {
        if (key.startsWith("sb-") && key.endsWith("-auth-token")) {
          sessionStorage.removeItem(key);
        }
      });
    } catch (err) {
      console.warn("[AUTH] sessionStorage cleanup failed", err);
    }

    this.currentUser = null;
    this.currentProfile = null;
  },

  getSession() {
    return this.currentUser;
  },

  getUser() {
    return this.currentUser;
  },

  getProfile() {
    return this.currentProfile;
  },

  hasPermission(permissionKey) {
    if (!this.currentProfile) return false;
    const permissions = this.roles[this.currentProfile.role];
    return permissions ? !!permissions[permissionKey] : false;
  },

  hasRole(roleName) {
    return this.currentProfile && this.currentProfile.role === roleName;
  },

  async logAction(action, detail) {
    if (!window.supabaseClient || !this.currentProfile) return;

    await window.supabaseClient.from("logs").insert({
      timestamp: new Date().toISOString(),
      username: this.currentProfile.username || "unknown",
      role: this.currentProfile.role || "unknown",
      action,
      detail,
    });
  },

  applyPermissionsToUI() {
    const protectedElements = document.querySelectorAll("[data-permission]");

    protectedElements.forEach((el) => {
      const permission = el.dataset.permission;
      if (!this.hasPermission(permission)) {
        el.remove();
      }
    });
  },
};

window.AuthService = AuthService;
