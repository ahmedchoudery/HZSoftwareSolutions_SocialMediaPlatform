(function () {
  const user = requireAuth();
  if (!user) return;

  const container = document.getElementById("requestsList");
  const navAvatar = document.getElementById("navAvatar");
  if (user.profilePic) navAvatar.src = avatarUrl(user.profilePic);

  async function loadRequests() {
    try {
      const list = await api("/follow/requests");
      if (!list || list.length === 0) {
        container.innerHTML = "<p class=\"empty-state\">No follow requests.</p>";
        return;
      }
      container.innerHTML = `
        <div class="requests-list">
          ${list
            .map(
              (r) => `
            <div class="request-item" data-request-id="${r._id}">
              <a href="profile.html?id=${r.follower._id}">
                <img src="${avatarUrl(r.follower.profilePic)}" alt="${escapeHtml(r.follower.username)}" />
              </a>
              <div class="meta">
                <a href="profile.html?id=${r.follower._id}" class="username">${escapeHtml(r.follower.username)}</a>
              </div>
              <div class="actions">
                <button type="button" class="accept">Accept</button>
                <button type="button" class="reject">Reject</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      `;
      container.querySelectorAll(".accept").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const item = btn.closest(".request-item");
          const id = item.getAttribute("data-request-id");
          try {
            await api("/follow/requests/" + id + "/accept", { method: "PUT" });
            item.remove();
            if (container.querySelectorAll(".request-item").length === 0) {
              container.innerHTML = "<p class=\"empty-state\">No follow requests.</p>";
            }
          } catch (e) {
            console.error(e);
          }
        });
      });
      container.querySelectorAll(".reject").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const item = btn.closest(".request-item");
          const id = item.getAttribute("data-request-id");
          try {
            await api("/follow/requests/" + id, { method: "DELETE" });
            item.remove();
            if (container.querySelectorAll(".request-item").length === 0) {
              container.innerHTML = "<p class=\"empty-state\">No follow requests.</p>";
            }
          } catch (e) {
            console.error(e);
          }
        });
      });
    } catch (err) {
      if (err.status === 401) redirectToLogin();
      else container.innerHTML = "<p class=\"empty-state\" style=\"color:var(--error);\">Could not load requests.</p>";
    }
  }

  function escapeHtml(s) {
    if (!s) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  loadRequests();
})();
