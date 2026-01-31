(function () {
  const user = requireAuth();
  if (!user) return;

  const params = new URLSearchParams(location.search);
  const profileId = params.get("id");
  const isOwnProfile = !profileId || profileId === user._id;

  const navAvatar = document.getElementById("navAvatar");
  if (user.profilePic) navAvatar.src = avatarUrl(user.profilePic);

  const container = document.getElementById("profileContent");

  async function loadProfile() {
    try {
      const id = profileId || user._id;
      const data = await api("/users/" + id);
      const { user: profileUser, posts = [], highlights = [] } = data;
      const me = getStoredUser();
      const isFollowing = data.user.isFollowing;
      const followRequestPending = data.user.followRequestPending;

      let actionsHtml = "";
      if (isOwnProfile) {
        actionsHtml = `
          <a href="follow-requests.html" class="btn">Follow requests</a>
          <a href="edit-profile.html" class="btn primary">Edit profile</a>
          <button type="button" class="btn" id="createStoryBtn">Add story</button>
          <button type="button" class="btn" id="createPostBtn">Create post</button>
        `;
      } else {
        if (isFollowing) {
          actionsHtml = `<button type="button" class="btn" id="unfollowBtn" data-user-id="${profileUser._id}">Following</button>`;
        } else if (followRequestPending) {
          actionsHtml = `<button type="button" class="btn" id="cancelRequestBtn" data-user-id="${profileUser._id}">Requested</button>`;
        } else {
          actionsHtml = `<button type="button" class="btn primary" id="followBtn" data-user-id="${profileUser._id}">Follow</button>`;
        }
        actionsHtml += `<a href="messages.html?userId=${profileUser._id}" class="btn primary">Message</a>`;
      }

      let highlightsHtml = "";
      if (highlights && highlights.length > 0) {
        highlightsHtml = `
          <div class="highlights-row">
            ${highlights
              .map(
                (h) => `
              <a class="highlight-item" href="highlight.html?id=${h._id}" title="${escapeHtml(h.name)}">
                <div class="circle">
                  <img src="${h.coverImage ? imageUrl(h.coverImage) : (h.stories && h.stories[0] && h.stories[0].mediaUrl) ? imageUrl(h.stories[0].mediaUrl) : "assets/default-avatar.png"}" alt="${escapeHtml(h.name)}" />
                </div>
                <span>${escapeHtml(h.name)}</span>
              </a>
            `
              )
              .join("")}
          </div>
        `;
      }

      container.innerHTML = `
        <div class="profile-header">
          <div class="profile-header-inner">
            <div class="profile-avatar-wrap">
              <img src="${avatarUrl(profileUser.profilePic)}" alt="${escapeHtml(profileUser.username)}" />
            </div>
            <div class="profile-info">
              <h1>${escapeHtml(profileUser.username)}</h1>
              <div class="profile-stats">
                <a href="followers.html?userId=${profileUser._id}&type=followers" class="profile-stat-link" title="View followers">
                  <span>${profileUser.followersCount || 0}</span> followers
                </a>
                <a href="followers.html?userId=${profileUser._id}&type=following" class="profile-stat-link" title="View following">
                  <span>${profileUser.followingCount || 0}</span> following
                </a>
                <span>${(posts && posts.length) || 0}</span> posts
              </div>
              ${profileUser.fullName ? `<div class="profile-bio"><strong>${escapeHtml(profileUser.fullName)}</strong></div>` : ""}
              ${profileUser.bio ? `<div class="profile-bio">${escapeHtml(profileUser.bio)}</div>` : ""}
              <div class="profile-actions">
                ${actionsHtml}
              </div>
            </div>
          </div>
        </div>
        ${highlightsHtml}
        <div class="profile-tabs">
          <a href="#" class="active" data-tab="posts">Posts</a>
        </div>
        <div class="profile-grid" id="profileGrid">
          ${(posts && posts.length)
            ? posts
                .map(
                  (p) => `
                <div class="profile-grid-item">
                  <a href="post.html?id=${p._id}">
                    <img src="${imageUrl(p.image)}" alt="Post" />
                  </a>
                </div>
              `
                )
                .join("")
            : "<p class=\"empty-state\">No posts yet.</p>"}
        </div>
      `;

      const grid = document.getElementById("profileGrid");
      if (grid && (!posts || posts.length === 0)) {
        grid.classList.remove("profile-grid");
        grid.innerHTML = "<p class=\"empty-state\">No posts yet.</p>";
      }

      const followBtn = document.getElementById("followBtn");
      const unfollowBtn = document.getElementById("unfollowBtn");
      const cancelRequestBtn = document.getElementById("cancelRequestBtn");
      if (followBtn) {
        followBtn.addEventListener("click", () => handleFollow(profileUser._id));
      }
      if (unfollowBtn) {
        unfollowBtn.addEventListener("click", () => handleUnfollow(profileUser._id));
      }
      if (cancelRequestBtn) {
        cancelRequestBtn.addEventListener("click", () => handleUnfollow(profileUser._id));
      }

      const createStoryBtn = document.getElementById("createStoryBtn");
      const createPostBtn = document.getElementById("createPostBtn");
      if (createStoryBtn) createStoryBtn.addEventListener("click", () => (window.location.href = "create-story.html"));
      if (createPostBtn) createPostBtn.addEventListener("click", () => (window.location.href = "post.html?create=1"));
    } catch (err) {
      if (err.status === 401) redirectToLogin();
      else if (err.status === 404) container.innerHTML = "<p class=\"empty-state\">User not found.</p>";
      else container.innerHTML = "<p class=\"empty-state\" style=\"color:var(--error);\">Could not load profile.</p>";
    }
  }

  async function handleFollow(targetId) {
    try {
      await api("/follow/" + targetId, { method: "POST" });
      loadProfile();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleUnfollow(targetId) {
    try {
      await api("/follow/" + targetId, { method: "DELETE" });
      loadProfile();
    } catch (e) {
      console.error(e);
    }
  }

  function escapeHtml(s) {
    if (!s) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  loadProfile();
})();
