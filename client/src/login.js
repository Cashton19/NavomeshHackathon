import './index.css';
import { NAV_ITEMS } from './components/navItems.js';
import { fetchCurrentUser, loginUser, logoutUser, registerUser } from './api/authApi.js';
import { clearSession, getSessionUser, isAuthenticated } from './utils/authSession.js';

const BASE_URL = import.meta.env.BASE_URL || '/';

function getRedirectTarget() {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get('redirect');
  const match = NAV_ITEMS.find((item) => item.id === requested);
  return match || NAV_ITEMS.find((item) => item.id === 'register-tree') || NAV_ITEMS[0];
}

function buildAppReturnUrl(tabId) {
  const url = new URL(BASE_URL, window.location.origin);
  if (tabId) {
    url.searchParams.set('tab', tabId);
  }
  return url.toString();
}

function evaluatePasswordStrength(password) {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  const labels = ['Too short (min 8 chars)', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-rose-400', 'bg-rose-500', 'bg-amber-400', 'bg-teal-500', 'bg-emerald-600'];
  return {
    score,
    label: password.length === 0 ? 'Enter at least 8 characters' : labels[score],
    colorClass: colors[score],
    widthPct: password.length === 0 ? 0 : Math.max(20, score * 25),
  };
}

function renderLoginPage() {
  const app = document.querySelector('#login-app');
  const targetMeta = getRedirectTarget();
  let mode = 'login'; // 'login' | 'register'
  let showPassword = false;

  app.innerHTML = `
    <div class="min-h-screen flex items-center justify-center px-4 py-10">
      <div class="w-full max-w-md space-y-5 view-enter">
        <!-- Brand Header -->
        <div class="text-center space-y-2">
          <a href="${BASE_URL}" class="inline-flex items-center gap-2.5 group">
            <span class="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-sm group-hover:scale-105 transition-transform">
              TP
            </span>
            <span class="text-xl font-bold text-emerald-950">Tree Tracker</span>
          </a>
          <p class="text-sm text-slate-600">
            Sign in to access <span class="font-semibold text-emerald-800">${targetMeta.label}</span>
          </p>
        </div>

        <!-- Active Session Card (shown if token already exists) -->
        <div id="existing-session-banner" class="hidden rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wider text-emerald-700">Active Session Found</p>
              <p id="session-user-email" class="text-sm font-semibold text-slate-900 mt-0.5"></p>
            </div>
            <span class="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">Signed In</span>
          </div>
          <div class="flex flex-wrap gap-2 pt-1">
            <a
              id="continue-session-link"
              href="${buildAppReturnUrl(targetMeta.id)}"
              class="flex-1 text-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Continue to ${targetMeta.label}
            </a>
            <button
              type="button"
              id="switch-account-btn"
              class="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>

        <!-- Main Auth Card -->
        <div class="rounded-3xl border border-emerald-200/80 bg-white p-6 sm:p-8 shadow-lg shadow-emerald-900/5 space-y-6">
          <!-- Mode Tabs -->
          <div class="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              id="tab-login"
              class="rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              id="tab-register"
              class="rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer"
            >
              Create Account
            </button>
          </div>

          <div id="auth-alert" class="hidden rounded-xl border px-4 py-3 text-sm"></div>

          <form id="auth-form" class="space-y-4" novalidate>
            <div id="name-field" class="hidden space-y-1.5">
              <label for="auth-name" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">Full Name</label>
              <input
                id="auth-name"
                name="name"
                type="text"
                autocomplete="name"
                placeholder="Cashton Nadar"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div class="space-y-1.5">
              <label for="auth-email" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">Email Address</label>
              <input
                id="auth-email"
                name="email"
                type="email"
                required
                autocomplete="email"
                placeholder="you@example.com"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <div class="space-y-1.5">
              <div class="flex items-center justify-between">
                <label for="auth-password" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">Password</label>
                <button type="button" id="toggle-password-btn" class="text-xs font-medium text-emerald-700 hover:underline cursor-pointer">
                  Show
                </button>
              </div>
              <input
                id="auth-password"
                name="password"
                type="password"
                required
                minlength="8"
                autocomplete="current-password"
                placeholder="••••••••"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
              <div id="strength-meter" class="hidden space-y-1 pt-1">
                <div class="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div id="strength-bar" class="h-full transition-all duration-300 rounded-full" style="width: 0%"></div>
                </div>
                <p id="strength-text" class="text-xs text-slate-500">Enter at least 8 characters</p>
              </div>
            </div>

            <div id="confirm-password-field" class="hidden space-y-1.5">
              <label for="auth-confirm-password" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">Confirm Password</label>
              <input
                id="auth-confirm-password"
                name="confirmPassword"
                type="password"
                autocomplete="new-password"
                placeholder="••••••••"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              />
            </div>

            <button
              type="submit"
              id="auth-submit-btn"
              class="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              Sign In
            </button>
          </form>

          <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <a href="${BASE_URL}" class="font-medium text-emerald-700 hover:underline">&larr; Back to Global Dashboard</a>
            <span class="font-mono text-[11px] text-slate-400">Bearer Session</span>
          </div>
        </div>
      </div>
    </div>
  `;

  const tabLogin = app.querySelector('#tab-login');
  const tabRegister = app.querySelector('#tab-register');
  const nameField = app.querySelector('#name-field');
  const confirmField = app.querySelector('#confirm-password-field');
  const strengthMeter = app.querySelector('#strength-meter');
  const strengthBar = app.querySelector('#strength-bar');
  const strengthText = app.querySelector('#strength-text');
  const passwordInput = app.querySelector('#auth-password');
  const confirmInput = app.querySelector('#auth-confirm-password');
  const emailInput = app.querySelector('#auth-email');
  const nameInput = app.querySelector('#auth-name');
  const togglePwdBtn = app.querySelector('#toggle-password-btn');
  const submitBtn = app.querySelector('#auth-submit-btn');
  const alertBox = app.querySelector('#auth-alert');
  const form = app.querySelector('#auth-form');
  const sessionBanner = app.querySelector('#existing-session-banner');
  const sessionUserEmail = app.querySelector('#session-user-email');
  const switchAccountBtn = app.querySelector('#switch-account-btn');

  function showAlert(message, tone = 'error') {
    const toneClasses =
      tone === 'success'
        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : 'border-rose-200 bg-rose-50 text-rose-900';
    alertBox.className = `rounded-xl border px-4 py-3 text-sm ${toneClasses}`;
    alertBox.textContent = message;
  }

  function clearAlert() {
    alertBox.className = 'hidden';
    alertBox.textContent = '';
  }

  function syncMode() {
    const isRegister = mode === 'register';
    tabLogin.className = `rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer ${
      !isRegister ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;
    tabRegister.className = `rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer ${
      isRegister ? 'bg-white text-emerald-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
    }`;

    nameField.classList.toggle('hidden', !isRegister);
    confirmField.classList.toggle('hidden', !isRegister);
    strengthMeter.classList.toggle('hidden', !isRegister);
    passwordInput.setAttribute('autocomplete', isRegister ? 'new-password' : 'current-password');
    submitBtn.textContent = isRegister ? 'Create Account' : 'Sign In';
    clearAlert();
  }

  function updateStrength() {
    const { label, colorClass, widthPct } = evaluatePasswordStrength(passwordInput.value);
    strengthBar.className = `h-full transition-all duration-300 rounded-full ${colorClass}`;
    strengthBar.style.width = `${widthPct}%`;
    strengthText.textContent = label;
  }

  tabLogin.addEventListener('click', () => {
    mode = 'login';
    syncMode();
  });

  tabRegister.addEventListener('click', () => {
    mode = 'register';
    syncMode();
    updateStrength();
  });

  togglePwdBtn.addEventListener('click', () => {
    showPassword = !showPassword;
    const nextType = showPassword ? 'text' : 'password';
    passwordInput.type = nextType;
    confirmInput.type = nextType;
    togglePwdBtn.textContent = showPassword ? 'Hide' : 'Show';
  });

  passwordInput.addEventListener('input', () => {
    if (mode === 'register') updateStrength();
  });

  switchAccountBtn.addEventListener('click', async () => {
    await logoutUser();
    sessionBanner.classList.add('hidden');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearAlert();

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    const name = nameInput.value.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      showAlert('Password must be at least 8 characters.');
      return;
    }
    if (mode === 'register') {
      if (!name) {
        showAlert('Please enter your name to create an account.');
        return;
      }
      if (password !== confirmInput.value) {
        showAlert('Passwords do not match.');
        return;
      }
    }

    submitBtn.disabled = true;
    submitBtn.textContent = mode === 'register' ? 'Creating account...' : 'Signing in...';

    try {
      if (mode === 'register') {
        await registerUser({ name, email, password });
      } else {
        await loginUser({ email, password });
      }
      window.location.assign(buildAppReturnUrl(targetMeta.id));
    } catch (error) {
      showAlert(error.message || 'Authentication failed. Ensure the auth backend is running.');
      submitBtn.disabled = false;
      submitBtn.textContent = mode === 'register' ? 'Create Account' : 'Sign In';
    }
  });

  syncMode();
  checkExistingSession(sessionBanner, sessionUserEmail);
}

async function checkExistingSession(banner, emailEl) {
  if (!isAuthenticated()) return;

  const cachedUser = getSessionUser();
  if (cachedUser?.email) {
    emailEl.textContent = cachedUser.email;
    banner.classList.remove('hidden');
  }

  try {
    const user = await fetchCurrentUser();
    if (user?.email) {
      emailEl.textContent = user.email;
      banner.classList.remove('hidden');
    }
  } catch (error) {
    if (error.status === 401) {
      clearSession();
      banner.classList.add('hidden');
    }
  }
}

renderLoginPage();
