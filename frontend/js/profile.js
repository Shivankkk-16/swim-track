/**
 * Personal Profile Page Logic
 */
(function () {
  "use strict";

  const {
    getToken,
    updateStoredUser,
    apiRequest,
    showAlert,
    hideAlert,
  } = window.SwimTrackAPI;

  const DEFAULT_AVATAR =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ccircle cx='50' cy='50' r='50' fill='%23E8F7FC'/%3E%3Ccircle cx='50' cy='38' r='16' fill='%230B2545'/%3E%3Cpath d='M22 84c4-16 18-24 28-24s24 8 28 24' fill='%230096C7'/%3E%3C/svg%3E";

  let currentProfilePicture = null;

  function applyProfileToUI(profile) {
    document.getElementById("profileCardName").textContent = profile.fullName || "Swimmer";
    document.getElementById("profileCardUsername").textContent = profile.username || "user";
    document.getElementById("profileCardEmail").textContent = profile.email || "-";
    document.getElementById("profileLevelBadge").textContent = profile.experienceLevel || "Beginner";

    const avatarEl = document.getElementById("avatarPreview");
    currentProfilePicture = profile.profilePicture || null;
    avatarEl.src = currentProfilePicture || DEFAULT_AVATAR;

    document.getElementById("fullName").value = profile.fullName || "";
    document.getElementById("age").value = profile.age !== null && profile.age !== undefined ? profile.age : "";
    document.getElementById("bodyWeightKg").value =
      profile.bodyWeightKg !== null && profile.bodyWeightKg !== undefined ? profile.bodyWeightKg : "";
    document.getElementById("heightCm").value =
      profile.heightCm !== null && profile.heightCm !== undefined ? profile.heightCm : "";
    document.getElementById("experienceLevel").value = profile.experienceLevel || "Beginner";
    document.getElementById("preferredPool").value = profile.preferredPool || "";
    document.getElementById("swimmingGoal").value = profile.swimmingGoal || "";
  }

  async function loadProfile() {
    if (!getToken()) return;
    try {
      const profile = await apiRequest("/api/profile");
      applyProfileToUI(profile);
    } catch (err) {
      showAlert("pageAlert", err.message || "Unable to load profile.");
    }
  }

  function buildPayload() {
    const fullName = document.getElementById("fullName").value.trim();
    const ageVal = document.getElementById("age").value.trim();
    const weightVal = document.getElementById("bodyWeightKg").value.trim();
    const heightVal = document.getElementById("heightCm").value.trim();
    const experienceLevel = document.getElementById("experienceLevel").value;
    const preferredPool = document.getElementById("preferredPool").value.trim();
    const swimmingGoal = document.getElementById("swimmingGoal").value.trim();

    return {
      fullName,
      age: ageVal === "" ? null : Number(ageVal),
      bodyWeightKg: weightVal === "" ? null : Number(weightVal),
      heightCm: heightVal === "" ? null : Number(heightVal),
      experienceLevel,
      preferredPool: preferredPool || null,
      swimmingGoal: swimmingGoal || null,
      profilePicture: currentProfilePicture,
    };
  }

  function setupEvents() {
    const fileInput = document.getElementById("profilePicFile");
    const removeBtn = document.getElementById("removePicBtn");
    const form = document.getElementById("profileForm");

    if (fileInput) {
      fileInput.addEventListener("change", (e) => {
        hideAlert("pageAlert");
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
          showAlert("pageAlert", "Please select a PNG, JPEG, or WebP image.");
          fileInput.value = "";
          return;
        }

        if (file.size > 400 * 1024) {
          showAlert("pageAlert", "Image must be smaller than 400 KB.");
          fileInput.value = "";
          return;
        }

        const reader = new FileReader();
        reader.onload = () => {
          currentProfilePicture = String(reader.result);
          document.getElementById("avatarPreview").src = currentProfilePicture;
        };
        reader.readAsDataURL(file);
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener("click", () => {
        hideAlert("pageAlert");
        currentProfilePicture = "";
        document.getElementById("avatarPreview").src = DEFAULT_AVATAR;
        if (fileInput) fileInput.value = "";
        showAlert("pageAlert", "Profile photo cleared. Click Save Profile to apply changes.", "info");
      });
    }

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideAlert("pageAlert");

        const payload = buildPayload();

        if (payload.fullName.length < 2) {
          showAlert("pageAlert", "Full name must be at least 2 characters.");
          return;
        }
        if (payload.age !== null && (!Number.isInteger(payload.age) || payload.age < 5 || payload.age > 120)) {
          showAlert("pageAlert", "Age must be between 5 and 120.");
          return;
        }
        if (payload.bodyWeightKg !== null && (Number.isNaN(payload.bodyWeightKg) || payload.bodyWeightKg < 20 || payload.bodyWeightKg > 300)) {
          showAlert("pageAlert", "Body weight must be between 20 and 300 kg.");
          return;
        }
        if (payload.heightCm !== null && (Number.isNaN(payload.heightCm) || payload.heightCm < 80 || payload.heightCm > 250)) {
          showAlert("pageAlert", "Height must be between 80 and 250 cm.");
          return;
        }

        const saveBtn = document.getElementById("saveProfileBtn");
        saveBtn.disabled = true;

        try {
          const updated = await apiRequest("/api/profile", {
            method: "PUT",
            body: payload,
          });
          applyProfileToUI(updated);
          updateStoredUser({ fullName: updated.fullName });
          if (window.SwimTrackLayout) {
            window.SwimTrackLayout.refreshUserDisplay(updated.fullName);
          }
          showAlert("pageAlert", "Profile updated successfully.", "success");
        } catch (err) {
          showAlert("pageAlert", err.message || "Unable to update profile.");
        } finally {
          saveBtn.disabled = false;
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupEvents();
    loadProfile();
  });
})();
