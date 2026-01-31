(function () {
  const user = requireAuth();
  if (!user) return;

  const params = new URLSearchParams(location.search);
  const userId = params.get("userId");
  const type = params.get("type"); // "followers" | "following"
  const listContainer = document.getElementById("listContainer");
  const pageTitle = document.getElementById("pageTitle");
  const backToProfile = document.getElementById("backToProfile");
  const suggestedTitle = document.getElementById("suggestedTitle");
  const suggestedContainer = document.getElementById("suggestedContainer");

  const navAvatar = document.getElementById("navAvatar");
  if (user.profilePic) navAvatar.src = avatarUrl(user.profilePic);

  if (userId) backToProfile.href = "profile.html?id=" + userId;
  else backToProfile.href = "profile.html";

  if (!userId || !type || (type !== "followers" && type !== "following")) {
    pageTitle.textContent = type === "followers" ? "Followers" : type === "following" ? "Following" : "People";
    listContainer.innerHTML = "<p class=\"empty-state\">Invalid page.</p>";
    return;
  }

  pageTitle.textContent = type === "followers" ? "Followers" : "Following";

  async function loadList() {
    try {
      const endpoint = type === "followers"
        ? "/follow/" + userId + "/followers"
        : "/follow/" + userId + "/following";
      const list = await api(endpoint);

      const userKey = type === "followers" ? "follower" : "following";
      const users = (list || []).map((item) => item[userKey]).filter(Boolean);

      if (users.length > 0) {
        listContainer.innerHTML = `
          <div class="followers-list">
            ${users.map((u) => renderUserRow(u, false)).join("")}
          </div>
        `;
        suggestedTitle.classList.add("hidden");
        suggestedContainer.classList.add("hidden");
        suggestedContainer.innerHTML = "";
      } else {
        listContainer.innerHTML = "<p class=\"empty-state\">No " + (type === "followers" ? "followers" : "following") + " yet.</p>";
        await loadSuggested();
      }
    } catch (err) {
      if (err.status === 401) redirectToLogin();
      else {
        listContainer.innerHTML = "<p class=\"empty-state\" style=\"color:var(--error);\">Could not load list.</p>";
        await loadSuggested();
      }
    }
  }

  async function loadSuggested() {
    try {
      const suggested = await api("/users/suggested");
      if (suggested && suggested.length > 0) {
        suggestedTitle.classList.remove("hidden");
        suggestedTitle.textContent = "Suggested for you";
        suggestedContainer.classList.remove("hidden");
        suggestedContainer.innerHTML = `
          <div class="followers-list">
            ${suggested.map((u) => renderUserRow(u, true)).join("")}
          </div>
        `;
        suggestedContainer.querySelectorAll(".follow-btn").forEach((btn) => {
          btn.addEventListener("click", async (e) => {
            e.preventDefault();
            const id = btn.getAttribute("data-user-id");
            try {
              await api("/follow/" + id, { method: "POST" });
              btn.textContent = "Following";
              btn.classList.remove("primary");
              btn.classList.add("following-btn");
              btn.disabled = true;
            } catch (err) {
              console.error(err);
            }
          });
        });
      } else {
        suggestedTitle.classList.add("hidden");
        suggestedContainer.classList.add("hidden");
        suggestedContainer.innerHTML = "";
      }
    } catch (err) {
      suggestedTitle.classList.add("hidden");
      suggestedContainer.classList.add("hidden");
    }
  }

  function renderUserRow(u, showFollowButton) {
    if (!u) return "";
    const name = u.fullName || u.username || "";
    return `
      <div class="user-list-item" data-user-id="${u._id}">
        <a href="profile.html?id=${u._id}">
          <img src="${avatarUrl(u.profilePic)}" alt="${escapeHtml(u.username)}" />
        </a>
        <div class="meta">
          <a href="profile.html?id=${u._id}" class="username">${escapeHtml(u.username)}</a>
          ${name ? `<div class="fullName">${escapeHtml(name)}</div>` : ""}
        </div>
        ${showFollowButton ? `<button type="button" class="btn primary follow-btn" data-user-id="${u._id}">Follow</button>` : ""}
      </div>
    `;
  }

  function escapeHtml(s) {
    if (!s) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  loadList();
})();
