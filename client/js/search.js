(function () {
  const user = requireAuth();
  if (!user) return;

  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const searchHint = document.getElementById("searchHint");
  const navAvatar = document.getElementById("navAvatar");
  if (user.profilePic) navAvatar.src = avatarUrl(user.profilePic);

  let debounceTimer;
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    const q = searchInput.value.trim();
    if (!q) {
      searchResults.classList.add("hidden");
      searchResults.innerHTML = "";
      searchHint.classList.remove("hidden");
      return;
    }
    searchHint.classList.add("hidden");
    debounceTimer = setTimeout(async () => {
      try {
        const list = await api("/users/search?q=" + encodeURIComponent(q));
        if (!list || list.length === 0) {
          searchResults.classList.remove("hidden");
          searchResults.innerHTML = "<p class=\"empty-state\" style=\"margin:0;padding:16px;\">No users found.</p>";
        } else {
          searchResults.classList.remove("hidden");
          searchResults.innerHTML = list
            .map(
              (u) => `
            <a class="search-result-item" href="profile.html?id=${u._id}">
              <img src="${avatarUrl(u.profilePic)}" alt="${escapeHtml(u.username)}" />
              <div>
                <div class="username">${escapeHtml(u.username)}</div>
                <div class="fullName">${escapeHtml(u.fullName || "")}</div>
              </div>
            </a>
          `
            )
            .join("");
        }
      } catch (err) {
        searchResults.classList.remove("hidden");
        searchResults.innerHTML = "<p class=\"empty-state\" style=\"margin:0;padding:16px;color:var(--error);\">Search failed.</p>";
      }
    }, 300);
  });
  searchInput.focus();

  function escapeHtml(s) {
    if (!s) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }
})();
