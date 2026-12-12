import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./account-config.js";

const setupPanel = document.querySelector("#account-setup");
const authForms = document.querySelector("#auth-forms");
const signedInPanel = document.querySelector("#signed-in");
const notice = document.querySelector("#account-notice");
const loginForm = document.querySelector("#login-panel");
const signupForm = document.querySelector("#signup-panel");
const resetForm = document.querySelector("#reset-panel");
const loginTab = document.querySelector("#login-tab");
const signupTab = document.querySelector("#signup-tab");
let recoveryMode = window.location.hash.includes("type=recovery");
const configured =
  /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL) &&
  SUPABASE_ANON_KEY.length > 20 &&
  !SUPABASE_ANON_KEY.includes("YOUR_");

function showNotice(message, kind = "error") {
  notice.textContent = message;
  notice.dataset.kind = kind;
  notice.hidden = false;
}

function clearNotice() {
  notice.hidden = true;
  notice.textContent = "";
}

function showTab(tab) {
  const isLogin = tab === "login";
  loginForm.hidden = !isLogin;
  signupForm.hidden = isLogin;
  resetForm.hidden = true;
  loginTab.classList.toggle("is-active", isLogin);
  signupTab.classList.toggle("is-active", !isLogin);
  loginTab.setAttribute("aria-selected", String(isLogin));
  signupTab.setAttribute("aria-selected", String(!isLogin));
  clearNotice();
}

if (!configured) {
  setupPanel.hidden = false;
  authForms.hidden = true;
} else {
  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  authForms.hidden = false;

  async function renderSession() {
    const { data, error } = await supabase.auth.getSession();
    if (error) {
      showNotice(error.message);
      return;
    }

    const user = data.session?.user;
    signedInPanel.hidden = !user || recoveryMode;
    authForms.hidden = Boolean(user) && !recoveryMode;
    if (user && !recoveryMode) {
      document.querySelector("#account-username").textContent =
        user.user_metadata?.username || "Customer";
      document.querySelector("#account-email").textContent = user.email || "";
    }
  }

  loginTab.addEventListener("click", () => showTab("login"));
  signupTab.addEventListener("click", () => showTab("signup"));

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearNotice();
    const form = new FormData(loginForm);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get("email")).trim(),
      password: String(form.get("password"))
    });
    if (error) {
      showNotice(error.message);
      return;
    }
    await renderSession();
    showNotice("You are signed in.", "success");
  });

  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearNotice();
    const form = new FormData(signupForm);
    const username = String(form.get("username")).trim();
    const { data, error } = await supabase.auth.signUp({
      email: String(form.get("email")).trim(),
      password: String(form.get("password")),
      options: { data: { username } }
    });
    if (error) {
      showNotice(error.message);
      return;
    }
    if (data.session) {
      await renderSession();
      showNotice("Your account is ready.", "success");
    } else {
      showNotice("Account created. Check your email to confirm your address.", "success");
    }
  });

  document.querySelector("#forgot-password").addEventListener("click", async () => {
    const email = document.querySelector("#login-email").value.trim();
    if (!email) {
      showNotice("Enter your email address first.");
      return;
    }
    const redirectTo = `${window.location.origin}${window.location.pathname}`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) {
      showNotice(error.message);
      return;
    }
    showNotice("If the account exists, a password reset link is on its way.", "success");
  });

  resetForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearNotice();
    const password = String(new FormData(resetForm).get("password"));
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      showNotice(error.message);
      return;
    }
    recoveryMode = false;
    window.history.replaceState(null, "", window.location.pathname);
    resetForm.hidden = true;
    await renderSession();
    showNotice("Your password has been updated.", "success");
  });

  document.querySelector("#sign-out").addEventListener("click", async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      showNotice(error.message);
      return;
    }
    signedInPanel.hidden = true;
    authForms.hidden = false;
    showTab("login");
    showNotice("You are signed out.", "success");
  });

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      recoveryMode = true;
      signedInPanel.hidden = true;
      authForms.hidden = false;
      loginForm.hidden = true;
      signupForm.hidden = true;
      resetForm.hidden = false;
      showNotice("Choose a new password for your account.", "success");
    } else if (session && !recoveryMode) {
      signedInPanel.hidden = false;
      authForms.hidden = true;
      document.querySelector("#account-username").textContent =
        session.user.user_metadata?.username || "Customer";
      document.querySelector("#account-email").textContent = session.user.email || "";
    }
  });

  if (recoveryMode) {
    loginForm.hidden = true;
    signupForm.hidden = true;
    resetForm.hidden = false;
    showNotice("Choose a new password for your account.", "success");
  } else {
    showTab("login");
  }

  renderSession();
}
