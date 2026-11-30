let cached;

export function consumeOAuthRedirect() {
  if (cached !== undefined) return cached;
  if (typeof window === "undefined") {
    cached = null;
    return cached;
  }

  const search = new URLSearchParams(window.location.search);
  const oauthError = search.get("oauth_error");
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const token = hash.get("token");
  const provider = hash.get("provider");

  if (!oauthError && !token) {
    cached = null;
    return cached;
  }

  window.history.replaceState({}, document.title, window.location.pathname);

  if (oauthError) {
    cached = { error: oauthError };
    return cached;
  }

  if (provider !== "github" && provider !== "google") {
    cached = { error: "That sign-in could not be completed." };
    return cached;
  }

  try {
    const user = JSON.parse(decodeURIComponent(hash.get("user") || "%7B%7D"));
    cached = {
      token,
      login: {
        type: provider,
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        githubUsername: user.githubUsername,
        avatar: user.avatar,
        bio: user.bio,
        profile: user.profile,
        provider: provider === "github" ? "GitHub" : "Google",
        token,
      },
    };
  } catch {
    cached = { error: "That sign-in could not be completed." };
  }

  return cached;
}
