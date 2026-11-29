/**
 * Login & Sign Up Page Logic
 */
(function () {
  "use strict";

  const {
    getToken,
    setAuth,
    clearAuth,
    apiRequest,
    showAlert,
    hideAlert,
  } = window.SwimTrackAPI;

  async function redirectIfAuthenticated() {
    const token = getToken();
    if (!token) return;
    try {
      await apiRequest("/api/auth/me", { skipAuthRedirect: true });
      window.location.href = "dashboard.html";
    } catch (_err) {
      clearAuth();
    }
  }

  function setupLoginForm() {
    const form = document.getElementById("loginForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAlert("authAlert");

      const identifier = document.getElementById("identifier").value.trim();
      const password = document.getElementById("password").value;
      const submitBtn = document.getElementById("loginBtn");

      if (!identifier || !password) {
        showAlert("authAlert", "Please enter both your email/username and password.");
        return;
      }

      submitBtn.disabled = true;
      const originalHtml = submitBtn.innerHTML;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Signing in...';

      try {
        const data = await apiRequest("/api/auth/login", {
          method: "POST",
          body: { identifier, password },
          skipAuthRedirect: true,
        });
        setAuth(data);
        window.location.href = "dashboard.html";
      } catch (err) {
        showAlert("authAlert", err.message || "Invalid login credentials.");
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    });
  }

  function setupSignupForm() {
    const form = document.getElementById("signupForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAlert("authAlert");

      const fullName = document.getElementById("fullName").value.trim();
      const username = document.getElementById("username").value.trim();
      const email = document.getElementById("email").value.trim();
      const password = document.getElementById("password").value;
      const confirmPassword = document.getElementById("confirmPassword").value;
      const submitBtn = document.getElementById("signupBtn");

      if (fullName.length < 2) {
        showAlert("authAlert", "Full name must be at least 2 characters.");
        return;
      }
      if (username.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(username)) {
        showAlert(
          "authAlert",
          "Username must be at least 3 characters and contain only letters, numbers, dots, underscores, or hyphens."
        );
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showAlert("authAlert", "Please enter a valid email address.");
        return;
      }
      if (password.length < 6) {
        showAlert("authAlert", "Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        showAlert("authAlert", "Password and confirm password do not match.");
        return;
      }

      submitBtn.disabled = true;
      const originalHtml = submitBtn.innerHTML;
      submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating account...';

      try {
        const data = await apiRequest("/api/auth/register", {
          method: "POST",
          body: { fullName, username, email, password, confirmPassword },
          skipAuthRedirect: true,
        });
        setAuth(data);
        window.location.href = "dashboard.html";
      } catch (err) {
        showAlert("authAlert", err.message || "Unable to create account.");
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    redirectIfAuthenticated();
    setupLoginForm();
    setupSignupForm();
  });
})();
