(function () {
  const user = requireAuth();
  if (!user) return;

  const params = new URLSearchParams(location.search);
  const openUserId = params.get("userId");
  const conversationsList = document.getElementById("conversationsList");
  const messagesPanel = document.getElementById("messagesPanel");
  const messagesEmpty = document.getElementById("messagesEmpty");
  const chatArea = document.getElementById("chatArea");
  const chatHeader = document.getElementById("chatHeader");
  const messagesChat = document.getElementById("messagesChat");
  const chatForm = document.getElementById("chatForm");
  const messageInput = document.getElementById("messageInput");
  const navAvatar = document.getElementById("navAvatar");
  if (user.profilePic) navAvatar.src = avatarUrl(user.profilePic);

  let currentConvoId = null;

  async function loadConversations() {
    try {
      const list = await api("/messages/conversations");
      if (!list || list.length === 0) {
        conversationsList.innerHTML = "<p class=\"empty-state\" style=\"margin:16px;\">No conversations yet.</p>";
      } else {
        conversationsList.innerHTML = list
          .map(
            (c) => `
          <a class="message-thread ${c.unread ? "unread" : ""}" href="#" data-convo-id="${c._id}" data-other='${JSON.stringify(c.other).replace(/'/g, "&#39;")}'>
            <img src="${avatarUrl(c.other.profilePic)}" alt="${escapeHtml(c.other.username)}" />
            <div class="meta">
              <div class="name">${escapeHtml(c.other.username)}</div>
              <div class="preview">${c.lastMessage ? escapeHtml(c.lastMessage.text) : "No messages"}</div>
            </div>
          </a>
        `
          )
          .join("");
        conversationsList.querySelectorAll(".message-thread").forEach((el) => {
          el.addEventListener("click", (e) => {
            e.preventDefault();
            const other = JSON.parse(el.getAttribute("data-other") || "{}");
            openChat(el.getAttribute("data-convo-id"), other);
          });
        });
      }
      if (openUserId) {
        const convo = await api("/messages/conversations", {
          method: "POST",
          body: { userId: openUserId },
        });
        openChat(convo._id, openUserId);
      }
    } catch (err) {
      if (err.status === 401) redirectToLogin();
      else conversationsList.innerHTML = "<p class=\"empty-state\" style=\"margin:16px;color:var(--error);\">Could not load conversations.</p>";
    }
  }

  async function openChat(convoId, otherUser) {
    currentConvoId = convoId;
    messagesEmpty.classList.add("hidden");
    chatArea.classList.remove("hidden");
    let other = otherUser;
    if (!other) {
      const list = await api("/messages/conversations");
      const c = list.find((x) => x._id === convoId);
      other = c ? c.other : { _id: "", username: "User", profilePic: "" };
    }
    chatHeader.innerHTML = `
      <a href="profile.html?id=${other._id}">
        <img src="${avatarUrl(other.profilePic)}" alt="${escapeHtml(other.username)}" />
      </a>
      <a href="profile.html?id=${other._id}" style="font-weight:600;color:var(--text);text-decoration:none;">${escapeHtml(other.username)}</a>
    `;
    const messages = await api("/messages/conversations/" + convoId + "/messages");
    messagesChat.innerHTML = (messages || [])
      .map((m) => {
        const isMe = m.sender._id === user._id;
        return `<div class="message-bubble ${isMe ? "sent" : ""}">${escapeHtml(m.text)}</div>`;
      })
      .join("");
    messagesChat.scrollTop = messagesChat.scrollHeight;
    chatForm.onsubmit = async (e) => {
      e.preventDefault();
      const text = messageInput.value.trim();
      if (!text) return;
      try {
        const newMsg = await api("/messages/conversations/" + convoId + "/messages", {
          method: "POST",
          body: { text },
        });
        const div = document.createElement("div");
        div.className = "message-bubble sent";
        div.textContent = newMsg.text;
        messagesChat.appendChild(div);
        messageInput.value = "";
        messagesChat.scrollTop = messagesChat.scrollHeight;
      } catch (err) {
        alert(err.message || "Failed to send");
      }
    };
  }

  function escapeHtml(s) {
    if (!s) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  loadConversations();
})();
