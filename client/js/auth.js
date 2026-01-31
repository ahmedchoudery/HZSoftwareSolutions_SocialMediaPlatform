// Redirect to feed if already logged in (on login/register pages)
if (typeof getToken === "function" && getToken() && (location.pathname.endsWith("login.html") || location.pathname.endsWith("register.html"))) {
  location.href = "index.html";
}
