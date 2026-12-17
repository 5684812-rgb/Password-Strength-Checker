// Password Shield - browser-only demonstration authentication.
// This is NOT production authentication. Use a server-side auth service for real users.

const landingScreen = document.getElementById("landingScreen");
const authScreen = document.getElementById("authScreen");
const appShell = document.getElementById("appShell");
const authForm = document.getElementById("authForm");
const authTitle = document.getElementById("authTitle");
const authDescription = document.getElementById("authDescription");
const authSubmit = document.getElementById("authSubmit");
const authMessage = document.getElementById("authMessage");
const nameField = document.getElementById("nameField");
const confirmField = document.getElementById("confirmField");
const fullNameInput = document.getElementById("fullName");
const emailInput = document.getElementById("email");
const accountPasswordInput = document.getElementById("accountPassword");
const confirmPasswordInput = document.getElementById("confirmPassword");
const loginTab = document.getElementById("showLogin");
const registerTab = document.getElementById("showRegister");

const USERS_KEY = "passwordShieldUsers";
const SESSION_KEY = "passwordShieldSession";
const PBKDF2_ITERATIONS = 210000;
let authMode = "login";

function getUsers() {
  try {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || "{}");
    return users && typeof users === "object" ? users : {};
  } catch {
    return {};
  }
}

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === "register";
  authTitle.textContent = registering ? "Create your account" : "Welcome back";
  authDescription.textContent = registering
    ? "Register to access the password strength checker."
    : "Sign in to continue to the password strength checker.";
  authSubmit.textContent = registering ? "Create account" : "Login";
  nameField.hidden = !registering;
  confirmField.hidden = !registering;
  fullNameInput.required = registering;
  confirmPasswordInput.required = registering;
  accountPasswordInput.autocomplete = registering ? "new-password" : "current-password";
  loginTab.classList.toggle("active", !registering);
  registerTab.classList.toggle("active", registering);
  authMessage.textContent = "";
}

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary);
}

function base64ToBytes(value) {
  return Uint8Array.from(atob(value), char => char.charCodeAt(0));
}

async function hashPassword(password, saltBytes) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2",
    salt: saltBytes,
    iterations: PBKDF2_ITERATIONS,
    hash: "SHA-256"
  }, keyMaterial, 256);
  return new Uint8Array(bits);
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

function showApp(user) {
  landingScreen.hidden = true;
  authScreen.hidden = true;
  appShell.hidden = false;
  document.getElementById("welcomeUser").textContent = user.name ? `Hi, ${user.name}` : user.email;
  document.title = "Password Shield | Checker";
}

function showAuth(mode = "login") {
  landingScreen.hidden = true;
  appShell.hidden = true;
  authScreen.hidden = false;
  document.title = "Password Shield | Sign in";
  accountPasswordInput.value = "";
  confirmPasswordInput.value = "";
  setAuthMode(mode);
}

function showLanding() {
  appShell.hidden = true;
  authScreen.hidden = true;
  landingScreen.hidden = false;
  document.title = "Password Shield | Build stronger password habits";
}

document.getElementById("landingLogin").addEventListener("click", () => showAuth("login"));
document.getElementById("heroLogin").addEventListener("click", () => showAuth("login"));
document.getElementById("landingRegister").addEventListener("click", () => showAuth("register"));
document.getElementById("heroGetStarted").addEventListener("click", () => showAuth("register"));
document.getElementById("bottomGetStarted").addEventListener("click", () => showAuth("register"));
const backToLandingButton = document.getElementById("backToLanding");
if (backToLandingButton) {
  backToLandingButton.addEventListener("click", showLanding);
}

loginTab.addEventListener("click", () => setAuthMode("login"));
registerTab.addEventListener("click", () => setAuthMode("register"));

authForm.addEventListener("submit", async event => {
  event.preventDefault();
  authMessage.textContent = "";
  authSubmit.disabled = true;

  try {
    if (!window.crypto?.subtle || !window.crypto?.getRandomValues) {
      throw new Error("Secure browser cryptography is unavailable. Open this project on localhost or HTTPS.");
    }

    const email = emailInput.value.trim().toLowerCase();
    const password = accountPasswordInput.value;
    const users = getUsers();

    if (authMode === "register") {
      const name = fullNameInput.value.trim();
      if (!name) throw new Error("Please enter your name.");
      if (password.length < 8) throw new Error("Use at least 8 characters for your account password.");
      if (password !== confirmPasswordInput.value) throw new Error("The passwords do not match.");
      if (users[email]) throw new Error("An account with this email already exists.");

      const salt = crypto.getRandomValues(new Uint8Array(16));
      const hash = await hashPassword(password, salt);
      users[email] = {
        name,
        salt: bytesToBase64(salt),
        hash: bytesToBase64(hash),
        iterations: PBKDF2_ITERATIONS
      };
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      sessionStorage.setItem(SESSION_KEY, email);
      showApp({ name, email });
    } else {
      const user = users[email];
      if (!user) throw new Error("No account found for this email. Please register first.");
      const salt = base64ToBytes(user.salt);
      const expectedHash = base64ToBytes(user.hash);
      const actualHash = await hashPassword(password, salt);
      if (!safeEqual(actualHash, expectedHash)) throw new Error("Incorrect email or password.");
      sessionStorage.setItem(SESSION_KEY, email);
      showApp({ name: user.name, email });
    }
  } catch (error) {
    authMessage.textContent = error.message || "Something went wrong. Please try again.";
  } finally {
    authSubmit.disabled = false;
  }
});

document.getElementById("logoutButton").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  showLanding();
});

// Restore a session for this browser tab; account data stays in this browser.
const savedSession = sessionStorage.getItem(SESSION_KEY);
if (savedSession) {
  const savedUser = getUsers()[savedSession];
  if (savedUser && savedUser.salt && savedUser.hash) {
    showApp({ name: savedUser.name || "", email: savedSession });
  } else {
    sessionStorage.removeItem(SESSION_KEY);
    showLanding();
  }
} else {
  showLanding();
}

// Existing password-checker functionality.
const passwordInput = document.getElementById("password");
const toggleButton = document.getElementById("togglePassword");
const strengthLabel = document.getElementById("strengthLabel");
const meter = document.querySelector(".meter");
const meterFill = document.getElementById("meterFill");
const summary = document.getElementById("summary");
const suggestions = document.getElementById("suggestions");

const checks = {
  length: document.getElementById("lengthCheck"),
  upper: document.getElementById("upperCheck"),
  lower: document.getElementById("lowerCheck"),
  number: document.getElementById("numberCheck"),
  symbol: document.getElementById("symbolCheck"),
  pattern: document.getElementById("patternCheck")
};

function setCheck(element, passed) {
  element.classList.toggle("pass", passed);
  element.querySelector(".check-icon").textContent = passed ? "✓" : "○";
}

function analyzePassword(password) {
  const result = {
    length: password.length >= 12,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
    pattern: !/(.)\1{2,}/.test(password) &&
             !/^(1234|abcd|qwerty|password)/i.test(password)
  };
  const passed = Object.values(result).filter(Boolean).length;
  const common = /password|qwerty|letmein|welcome|admin|123456/i.test(password);
  const score = password.length === 0 ? 0 :
    Math.max(0, passed - (common ? 2 : 0) - (password.length < 8 ? 1 : 0));

  let level = "Very weak";
  let meterValue = 1;
  if (password.length === 0) {
    level = "Not checked";
    meterValue = 0;
  } else if (score >= 6 && password.length >= 14 && !common) {
    level = "Strong";
    meterValue = 4;
  } else if (score >= 5 && password.length >= 12 && !common) {
    level = "Good";
    meterValue = 3;
  } else if (score >= 3 && password.length >= 8 && !common) {
    level = "Fair";
    meterValue = 2;
  }
  return { result, level, meterValue, common };
}

function updateAnalysis() {
  const password = passwordInput.value;
  if (!password) {
    Object.values(checks).forEach(el => setCheck(el, false));
    strengthLabel.textContent = "Not checked";
    meterFill.style.width = "0%";
    meter.setAttribute("aria-valuenow", "0");
    summary.textContent = "Enter a sample password to see its characteristics.";
    suggestions.innerHTML = "<li>Use a longer, unique passphrase and avoid predictable details.</li>";
    return;
  }
  const analysis = analyzePassword(password);
  Object.entries(analysis.result).forEach(([key, value]) => setCheck(checks[key], value));
  const colors = ["#b6b1bf", "#dc5360", "#e39a36", "#4b9b78", "#18865c"];
  strengthLabel.textContent = analysis.level;
  strengthLabel.style.color = colors[analysis.meterValue];
  meterFill.style.width = `${analysis.meterValue * 25}%`;
  meterFill.style.background = colors[analysis.meterValue];
  meter.setAttribute("aria-valuenow", String(analysis.meterValue));
  summary.textContent = analysis.common
    ? "This contains a commonly used or predictable pattern. Choose a more original passphrase."
    : "This is a simple educational estimate based on the checklist below.";

  const tips = [];
  if (!analysis.result.length) tips.push("Aim for at least 12 characters; longer passphrases are generally better.");
  if (!analysis.result.upper || !analysis.result.lower) tips.push("Consider a mix of uppercase and lowercase letters.");
  if (!analysis.result.number) tips.push("Consider including numbers where they fit naturally.");
  if (!analysis.result.symbol) tips.push("Consider including a symbol.");
  if (!analysis.result.pattern || analysis.common) tips.push("Avoid common words, sequences and repeated characters.");
  if (tips.length === 0) tips.push("Good checklist result. Keep this password unique and enable multi-factor authentication.");
  suggestions.innerHTML = tips.map(tip => `<li>${tip}</li>`).join("");
}

passwordInput.addEventListener("input", updateAnalysis);
toggleButton.addEventListener("click", () => {
  const isHidden = passwordInput.type === "password";
  passwordInput.type = isHidden ? "text" : "password";
  toggleButton.textContent = isHidden ? "Hide" : "Show";
  toggleButton.setAttribute("aria-label", isHidden ? "Hide password" : "Show password");
});

const lengthSlider = document.getElementById("length");
const lengthValue = document.getElementById("lengthValue");
lengthSlider.addEventListener("input", () => { lengthValue.textContent = lengthSlider.value; });

function secureRandomIndex(max) {
  const values = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  let value;
  do {
    crypto.getRandomValues(values);
    value = values[0];
  } while (value >= limit);
  return value % max;
}

document.getElementById("generateButton").addEventListener("click", () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?-_";
  const length = Number(lengthSlider.value);
  let generated = "";
  for (let i = 0; i < length; i++) generated += alphabet[secureRandomIndex(alphabet.length)];
  document.getElementById("generatedPassword").textContent = generated;
  document.getElementById("copyButton").disabled = false;
  document.getElementById("copyStatus").textContent = "Generated locally. Treat this as a demo; don't reuse it for an important account.";
});

document.getElementById("copyButton").addEventListener("click", async () => {
  const value = document.getElementById("generatedPassword").textContent;
  try {
    await navigator.clipboard.writeText(value);
    document.getElementById("copyStatus").textContent = "Copied to clipboard.";
  } catch {
    document.getElementById("copyStatus").textContent = "Clipboard access is unavailable in this browser. Select and copy the text manually.";
  }
});
