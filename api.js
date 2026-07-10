/**
 * Wrapper centralisé pour tous les appels à l'API Kadea Chat.
 * Gère les headers, l'authentification et les erreurs (réseau, serveur, auth).
 */

class ApiError extends Error {
  constructor(message, status, errors = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

const Api = {
  getApiKey() {
    return localStorage.getItem(CONFIG.STORAGE_KEYS.API_KEY) || "";
  },

  getToken() {
    return localStorage.getItem(CONFIG.STORAGE_KEYS.TOKEN) || "";
  },

  /**
   * Effectue une requête vers l'API et normalise les erreurs.
   * @param {string} path - ex: "/auth/login"
   * @param {object} options - method, body, auth (bool)
   */
  async request(path, { method = "GET", body = null, auth = true } = {}) {
    const headers = { "Content-Type": "application/json" };

    const apiKey = this.getApiKey();
    if (apiKey) headers["x-api-key"] = apiKey;

    if (auth) {
      const token = this.getToken();
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }

    let response;
    try {
      response = await fetch(`${CONFIG.API_BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (networkError) {
      throw new ApiError(
        "Impossible de contacter le serveur. Vérifiez votre connexion internet.",
        0
      );
    }

    let payload = null;
    try {
      payload = await response.json();
    } catch (_) {
      // Réponse non-JSON (ex: 502 HTML de Render)
    }

    if (!response.ok) {
      const message =
        (payload && payload.message) ||
        (response.status === 401
          ? "Session expirée ou identifiants invalides."
          : response.status >= 500
          ? "Une erreur serveur est survenue. Réessayez plus tard."
          : "Une erreur est survenue.");
      throw new ApiError(message, response.status, (payload && payload.errors) || []);
    }

    return payload;
  },

  // ---- Auth ----
  register(data) {
    return this.request("/auth/register", { method: "POST", body: data, auth: false });
  },
  login(data) {
    return this.request("/auth/login", { method: "POST", body: data, auth: false });
  },
  me() {
    return this.request("/auth/me");
  },
  logout() {
    return this.request("/auth/logout", { method: "POST" });
  },
  forgotPassword(email) {
    return this.request("/auth/forgot-password", { method: "POST", body: { email }, auth: false });
  },
  resetPassword(code, newPassword) {
    return this.request("/auth/reset-password", {
      method: "POST",
      body: { code, newPassword },
      auth: false,
    });
  },

  // ---- Users ----
  listUsers() {
    return this.request("/users");
  },
  updateMe(data) {
    return this.request("/users/me", { method: "PATCH", body: data });
  },
  getUser(id) {
    return this.request(`/users/${id}`);
  },

  // ---- Conversations ----
  listConversations() {
    return this.request("/conversations");
  },
  createConversation(data) {
    return this.request("/conversations", { method: "POST", body: data });
  },
  getConversation(id) {
    return this.request(`/conversations/${id}`);
  },
  deleteConversation(id) {
    return this.request(`/conversations/${id}`, { method: "DELETE" });
  },

  // ---- Messages ----
  listMessages(conversationId) {
    return this.request(`/conversations/${conversationId}/messages`);
  },
  sendMessage(conversationId, content) {
    return this.request(`/conversations/${conversationId}/messages`, {
      method: "POST",
      body: { content },
    });
  },
  editMessage(id, content) {
    return this.request(`/messages/${id}`, { method: "PATCH", body: { content } });
  },
  deleteMessage(id) {
    return this.request(`/messages/${id}`, { method: "DELETE" });
  },
};
