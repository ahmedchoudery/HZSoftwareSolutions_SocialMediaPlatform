(function () {
  const user = requireAuth();
  if (!user) return;

  const form = document.getElementById("editForm");
  const fullName = document.getElementById("fullName");
  const bio = document.getElementById("bio");
  const isPrivate = document.getElementById("isPrivate");
  const avatarPreview = document.getElementById("avatarPreview");
  const errorMsg = document.getElementById("errorMsg");

  fullName.value = user.fullName || "";
  bio.value = user.bio || "";
  isPrivate.checked = user.isPrivate || false;
  if (user.profilePic) avatarPreview.src = avatarUrl(user.profilePic);

  form.avatar.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      const url = URL.createObjectURL(file);
      avatarPreview.src = url;
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errorMsg.classList.add("hidden");
    try {
      const updates = {
        fullName: fullName.value.trim(),
        bio: bio.value.trim(),
        isPrivate: isPrivate.checked,
      };
      await api("/users/me", { method: "PUT", body: updates });
      if (form.avatar.files[0]) {
        const fd = new FormData();
        fd.append("avatar", form.avatar.files[0]);
        await api("/users/me/avatar", {
          method: "POST",
          body: fd,
          headers: {},
        });
      }
      const me = await api("/users/me");
      localStorage.setItem("user", JSON.stringify(me));
      window.location.href = "profile.html";
    } catch (err) {
      errorMsg.textContent = err.message || "Update failed";
      errorMsg.classList.remove("hidden");
    }
  });
})();
