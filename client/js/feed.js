(function () {
  const user = requireAuth();
  if (!user) return;

  const storiesBar = document.getElementById("storiesBar");
  const feedPosts = document.getElementById("feedPosts");
  const sidebar = document.getElementById("sidebar");
  const navAvatar = document.getElementById("navAvatar");
  const navProfile = document.getElementById("navProfile");

  if (user.profilePic) navAvatar.src = avatarUrl(user.profilePic);
  navProfile.href = "profile.html";

  if (sidebar) {
    const sidebarAvatar = document.getElementById("sidebarAvatar");
    const sidebarAvatarLink = document.getElementById("sidebarAvatarLink");
    const sidebarUsername = document.getElementById("sidebarUsername");
    const sidebarFullName = document.getElementById("sidebarFullName");
    if (sidebarAvatar) sidebarAvatar.src = avatarUrl(user.profilePic);
    if (sidebarAvatarLink) sidebarAvatarLink.href = "profile.html";
    if (sidebarUsername) {
      sidebarUsername.textContent = user.username;
      sidebarUsername.href = "profile.html";
    }
    if (sidebarFullName) sidebarFullName.textContent = user.fullName || user.username;
    sidebar.classList.remove("hidden");
  }

  async function loadStories() {
    try {
      const list = await api("/stories/feed");
      if (!list || list.length === 0) {
        storiesBar.innerHTML = "<p class=\"empty-state\" style=\"margin:0;\">No stories yet. Share a story from your profile!</p>";
        return;
      }
      storiesBar.innerHTML = list
        .map(
          (g) => `
        <a class="story-item" href="#" data-user-id="${g.user._id}" data-stories='${JSON.stringify(g.stories)}'>
          <div class="story-avatar-wrap">
            <div class="story-avatar-inner">
              <img src="${avatarUrl(g.user.profilePic)}" alt="${g.user.username}" />
            </div>
          </div>
          <span>${escapeHtml(g.user.username)}</span>
        </a>
      `
        )
        .join("");
      storiesBar.querySelectorAll(".story-item").forEach((el) => {
        el.addEventListener("click", (e) => {
          e.preventDefault();
          const stories = JSON.parse(el.getAttribute("data-stories") || "[]");
          if (stories.length) {
            sessionStorage.setItem("viewStories", JSON.stringify(stories));
            window.open("story-viewer.html", "story", "width=400,height=600");
          }
        });
      });
    } catch (err) {
      storiesBar.innerHTML = "<p class=\"empty-state\" style=\"margin:0;color:var(--error);\">Could not load stories.</p>";
    }
  }

  async function loadFeed() {
    try {
      const posts = await api("/posts/feed");
      if (!posts || posts.length === 0) {
        feedPosts.innerHTML = "<p class=\"empty-state\">No posts in your feed. Follow people to see their posts!</p>";
        return;
      }
      feedPosts.innerHTML = posts.map((p) => renderPost(p)).join("");
      feedPosts.querySelectorAll(".post-like-btn").forEach((btn) => {
        btn.addEventListener("click", handleLike);
      });
      feedPosts.querySelectorAll(".post-comments-link").forEach((el) => {
        el.addEventListener("click", (e) => {
          e.preventDefault();
          window.location.href = "post.html?id=" + el.getAttribute("data-post-id");
        });
      });
    } catch (err) {
      if (err.status === 401) redirectToLogin();
      else feedPosts.innerHTML = "<p class=\"empty-state\" style=\"color:var(--error);\">Could not load feed.</p>";
    }
  }

  function renderPost(p) {
    const isLiked = p.likes && p.likes.some((l) => (l._id || l) === user._id);
    const likesCount = (p.likes && p.likes.length) || 0;
    return `
    <article class="post-card" data-post-id="${p._id}">
      <div class="post-header">
        <a href="profile.html?id=${p.user._id}">
          <img class="post-avatar" src="${avatarUrl(p.user.profilePic)}" alt="${escapeHtml(p.user.username)}" />
        </a>
        <a class="post-user-link" href="profile.html?id=${p.user._id}">${escapeHtml(p.user.username)}</a>
      </div>
      <a href="post.html?id=${p._id}">
        <img class="post-image" src="${imageUrl(p.image)}" alt="Post" />
      </a>
      <div class="post-actions">
        <button type="button" class="post-like-btn ${isLiked ? "liked" : ""}" data-post-id="${p._id}" aria-label="Like">
          ${isLiked ? "❤️" : "🤍"}
        </button>
        <a href="post.html?id=${p._id}" class="post-comments-link" data-post-id="${p._id}">💬</a>
      </div>
      ${likesCount ? `<div class="post-likes">${likesCount} like${likesCount !== 1 ? "s" : ""}</div>` : ""}
      ${p.caption ? `<div class="post-caption"><span class="username">${escapeHtml(p.user.username)}</span>${escapeHtml(p.caption)}</div>` : ""}
      <a href="post.html?id=${p._id}" class="post-comments-link" data-post-id="${p._id}">View all comments</a>
    </article>
    `;
  }

  async function handleLike(e) {
    const btn = e.currentTarget;
    const postId = btn.getAttribute("data-post-id");
    try {
      const updated = await api("/posts/" + postId + "/like", { method: "POST" });
      const isLiked = updated.likes && updated.likes.some((l) => (l._id || l) === user._id);
      btn.classList.toggle("liked", isLiked);
      btn.textContent = isLiked ? "❤️" : "🤍";
      const card = document.querySelector(`.post-card[data-post-id="${postId}"]`);
      const likesEl = card && card.querySelector(".post-likes");
      const count = (updated.likes && updated.likes.length) || 0;
      if (likesEl) likesEl.textContent = count ? count + " like" + (count !== 1 ? "s" : "") : "";
      if (!count && likesEl) likesEl.remove();
      else if (count && !likesEl && card) {
        const actions = card.querySelector(".post-actions");
        const div = document.createElement("div");
        div.className = "post-likes";
        div.textContent = count + " like" + (count !== 1 ? "s" : "");
        actions.after(div);
      }
    } catch (err) {
      console.error(err);
    }
  }

  function escapeHtml(s) {
    if (!s) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  loadStories();
  loadFeed();
})();
