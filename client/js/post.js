(function () {
  const user = requireAuth();
  if (!user) return;

  const params = new URLSearchParams(location.search);
  const postId = params.get("id");
  const create = params.get("create");
  const postContent = document.getElementById("postContent");
  const createPostForm = document.getElementById("createPostForm");
  const navAvatar = document.getElementById("navAvatar");
  if (user.profilePic) navAvatar.src = avatarUrl(user.profilePic);

  if (create === "1") {
    postContent.classList.add("hidden");
    createPostForm.classList.remove("hidden");
    document.getElementById("newPostForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target;
      const file = form.image.files[0];
      if (!file) return;
      const fd = new FormData();
      fd.append("image", file);
      fd.append("caption", form.caption.value.trim());
      try {
        await api("/posts", {
          method: "POST",
          body: fd,
          headers: {},
        });
        window.location.href = "profile.html";
      } catch (err) {
        alert(err.message || "Failed to create post");
      }
    });
    return;
  }

  if (!postId) {
    postContent.innerHTML = "<p class=\"empty-state\">Post not found.</p>";
    return;
  }

  async function loadPost() {
    try {
      const data = await api("/posts/" + postId);
      const { post, comments = [] } = data;
      const isLiked = post.likes && post.likes.some((l) => (l._id || l) === user._id);

      postContent.innerHTML = `
        <div class="post-detail">
          <div class="post-image-side">
            <img src="${imageUrl(post.image)}" alt="Post" />
          </div>
          <div class="comments-side">
            <div class="comments-header">
              <a href="profile.html?id=${post.user._id}">
                <img src="${avatarUrl(post.user.profilePic)}" alt="${escapeHtml(post.user.username)}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;" />
              </a>
              <a href="profile.html?id=${post.user._id}" style="font-weight:600;color:var(--text);text-decoration:none;">${escapeHtml(post.user.username)}</a>
            </div>
            <div class="comments-list" id="commentsList">
              ${(comments || [])
                .map(
                  (c) => `
                <div class="comment-item">
                  <a href="profile.html?id=${c.user._id}"><img src="${avatarUrl(c.user.profilePic)}" alt="${escapeHtml(c.user.username)}" /></a>
                  <div class="comment-text">
                    <span class="username">${escapeHtml(c.user.username)}</span> ${escapeHtml(c.text)}
                  </div>
                </div>
              `
                )
                .join("")}
            </div>
            <div class="post-actions" style="padding:8px 16px;border-top:1px solid var(--border);">
              <button type="button" class="post-like-btn ${isLiked ? "liked" : ""}" data-post-id="${post._id}">${isLiked ? "❤️" : "🤍"}</button>
            </div>
            ${post.caption ? `<div class="post-caption" style="padding:0 16px 8px;"><span class="username">${escapeHtml(post.user.username)}</span> ${escapeHtml(post.caption)}</div>` : ""}
            <form class="comment-form" id="commentForm">
              <input type="text" placeholder="Add a comment…" id="commentInput" />
              <button type="submit">Post</button>
            </form>
          </div>
        </div>
      `;

      const commentForm = document.getElementById("commentForm");
      const commentInput = document.getElementById("commentInput");
      const commentsList = document.getElementById("commentsList");

      commentForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const text = commentInput.value.trim();
        if (!text) return;
        try {
          const newComment = await api("/posts/" + postId + "/comments", {
            method: "POST",
            body: { text },
          });
          const div = document.createElement("div");
          div.className = "comment-item";
          div.innerHTML = `
            <a href="profile.html?id=${newComment.user._id}"><img src="${avatarUrl(newComment.user.profilePic)}" alt="${escapeHtml(newComment.user.username)}" /></a>
            <div class="comment-text">
              <span class="username">${escapeHtml(newComment.user.username)}</span> ${escapeHtml(newComment.text)}
            </div>
          `;
          commentsList.appendChild(div);
          commentInput.value = "";
        } catch (err) {
          alert(err.message || "Failed to post comment");
        }
      });

      const likeBtn = postContent.querySelector(".post-like-btn");
      likeBtn.addEventListener("click", async () => {
        try {
          const updated = await api("/posts/" + postId + "/like", { method: "POST" });
          const isLiked = updated.likes && updated.likes.some((l) => (l._id || l) === user._id);
          likeBtn.classList.toggle("liked", isLiked);
          likeBtn.textContent = isLiked ? "❤️" : "🤍";
        } catch (err) {
          console.error(err);
        }
      });
    } catch (err) {
      if (err.status === 401) redirectToLogin();
      else if (err.status === 404) postContent.innerHTML = "<p class=\"empty-state\">Post not found.</p>";
      else postContent.innerHTML = "<p class=\"empty-state\" style=\"color:var(--error);\">Could not load post.</p>";
    }
  }

  function escapeHtml(s) {
    if (!s) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  loadPost();
})();
