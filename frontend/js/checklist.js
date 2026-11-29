/**
 * Interactive Pre / During / After Swim Checklist Page Logic
 */
(function () {
  "use strict";

  const {
    getToken,
    apiRequest,
    showAlert,
    hideAlert,
    escapeHtml,
  } = window.SwimTrackAPI;

  const PHASES = ["BEFORE", "DURING", "AFTER"];

  function renderChecklist(data) {
    document.getElementById("checklistCompletedCount").textContent = data.completedItems;
    document.getElementById("checklistTotalCount").textContent = data.totalItems;
    document.getElementById("checklistPercentage").textContent = `${data.completionPercentage}%`;

    const bar = document.getElementById("checklistProgressBar");
    bar.style.width = `${data.completionPercentage}%`;
    bar.setAttribute("aria-valuenow", String(data.completionPercentage));

    const items = data.items || [];

    PHASES.forEach((phase) => {
      const container = document.getElementById(`list${phase}`);
      const badge = document.getElementById(`count${phase}`);
      const phaseItems = items.filter((item) => item.phase === phase);
      const doneCount = phaseItems.filter((item) => item.completed).length;

      badge.textContent = `${doneCount}/${phaseItems.length}`;

      if (!phaseItems.length) {
        container.innerHTML = '<div class="small text-muted py-3 text-center">No items in this phase.</div>';
        return;
      }

      container.innerHTML = phaseItems
        .map((item) => {
          const canDelete = item.isCustom === true || item.id > 16;
          return `
            <div class="checklist-row ${item.completed ? "completed" : ""}" data-item-id="${item.id}">
              <input
                type="checkbox"
                class="form-check-input mt-0 checklist-checkbox"
                id="chk-${item.id}"
                data-id="${item.id}"
                ${item.completed ? "checked" : ""}
              >
              <label for="chk-${item.id}" class="checklist-label flex-grow-1 mb-0 small" style="cursor: pointer;">
                ${escapeHtml(item.label)}
              </label>
              ${
                canDelete
                  ? `<button type="button" class="btn btn-sm btn-link text-danger p-0 delete-checklist-btn" data-id="${item.id}" title="Delete custom item">
                       <i class="bi bi-x-lg"></i>
                     </button>`
                  : ""
              }
            </div>
          `;
        })
        .join("");
    });
  }

  async function loadChecklist() {
    if (!getToken()) return;
    try {
      const data = await apiRequest("/api/checklist");
      renderChecklist(data);
    } catch (err) {
      showAlert("pageAlert", err.message || "Unable to load checklist.");
    }
  }

  function setupEvents() {
    const form = document.getElementById("addChecklistForm");
    const resetBtn = document.getElementById("resetChecklistBtn");

    PHASES.forEach((phase) => {
      const container = document.getElementById(`list${phase}`);
      if (!container) return;

      container.addEventListener("change", async (e) => {
        const checkbox = e.target.closest(".checklist-checkbox");
        if (!checkbox) return;
        const id = Number(checkbox.dataset.id);
        hideAlert("pageAlert");
        try {
          const updated = await apiRequest(`/api/checklist/${id}`, {
            method: "PUT",
            body: { completed: checkbox.checked },
          });
          renderChecklist(updated);
        } catch (err) {
          checkbox.checked = !checkbox.checked;
          showAlert("pageAlert", err.message || "Unable to update checklist item.");
        }
      });

      container.addEventListener("click", async (e) => {
        const delBtn = e.target.closest(".delete-checklist-btn");
        if (!delBtn) return;
        const id = Number(delBtn.dataset.id);
        hideAlert("pageAlert");
        try {
          const updated = await apiRequest(`/api/checklist/${id}`, { method: "DELETE" });
          renderChecklist(updated);
        } catch (err) {
          showAlert("pageAlert", err.message || "Unable to delete checklist item.");
        }
      });
    });

    if (form) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        hideAlert("pageAlert");

        const phase = document.getElementById("checklistPhase").value;
        const labelInput = document.getElementById("checklistLabel");
        const label = labelInput.value.trim();

        if (label.length < 2) {
          showAlert("pageAlert", "Checklist item label must be at least 2 characters.");
          return;
        }

        const addBtn = document.getElementById("addChecklistBtn");
        addBtn.disabled = true;

        try {
          const updated = await apiRequest("/api/checklist", {
            method: "POST",
            body: { phase, label },
          });
          labelInput.value = "";
          renderChecklist(updated);
          showAlert("pageAlert", "Checklist item added.", "success");
        } catch (err) {
          showAlert("pageAlert", err.message || "Unable to add checklist item.");
        } finally {
          addBtn.disabled = false;
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", async () => {
        hideAlert("pageAlert");
        try {
          const updated = await apiRequest("/api/checklist/reset", { method: "POST" });
          renderChecklist(updated);
          showAlert("pageAlert", "Checklist reset for your next swim.", "info");
        } catch (err) {
          showAlert("pageAlert", err.message || "Unable to reset checklist.");
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    setupEvents();
    loadChecklist();
  });
})();
