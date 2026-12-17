import{a as e,i as t,t as n}from"./authSession-COEU4tBD.js";import{a as r,i,n as a,r as o,t as s}from"./authApi-Djxd81N5.js";var c=`/NavomeshHackathon/`;function l(e){let t=new URL(c,window.location.origin);return e&&t.searchParams.set(`tab`,e),t.toString()}function u(e){let t=0;return e.length>=8&&(t+=1),/[A-Z]/.test(e)&&/[a-z]/.test(e)&&(t+=1),/\d/.test(e)&&(t+=1),/[^A-Za-z0-9]/.test(e)&&(t+=1),{score:t,label:e.length===0?`Enter at least 8 characters`:[`Too short (min 8 chars)`,`Weak`,`Fair`,`Good`,`Strong`][t],colorClass:[`bg-rose-400`,`bg-rose-500`,`bg-amber-400`,`bg-teal-500`,`bg-emerald-600`][t],widthPct:e.length===0?0:Math.max(20,t*25)}}async function d(r,i){if(!e())return;let a=t();a?.email&&(i.textContent=a.email,r.classList.remove(`hidden`));try{let e=await s();e?.email&&(i.textContent=e.email,r.classList.remove(`hidden`))}catch(e){e.status===401&&(n(),r.classList.add(`hidden`))}}(function(){let e=document.querySelector(`#login-app`),t=function(){let e=new URLSearchParams(window.location.search).get(`redirect`);return r.find(t=>t.id===e)||r.find(e=>e.id===`register-tree`)||r[0]}(),n=`login`,s=!1;e.innerHTML=`
    <div class="min-h-screen flex items-center justify-center px-4 py-10">
      <div class="w-full max-w-md space-y-5 view-enter">
        <!-- Brand Header -->
        <div class="text-center space-y-2">
          <a href="${c}" class="inline-flex items-center gap-2.5 group">
            <span class="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-bold text-lg shadow-sm group-hover:scale-105 transition-transform">
              TP
            </span>
            <span class="text-xl font-bold text-emerald-950">Tree Tracker</span>
          </a>
          <p class="text-sm text-slate-600">
            Sign in to access <span class="font-semibold text-emerald-800">${t.label}</span>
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
              href="${l(t.id)}"
              class="flex-1 text-center rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
            >
              Continue to ${t.label}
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
            <a href="${c}" class="font-medium text-emerald-700 hover:underline">&larr; Back to Global Dashboard</a>
            <span class="font-mono text-[11px] text-slate-400">Bearer Session</span>
          </div>
        </div>
      </div>
    </div>
  `;let f=e.querySelector(`#tab-login`),p=e.querySelector(`#tab-register`),m=e.querySelector(`#name-field`),h=e.querySelector(`#confirm-password-field`),g=e.querySelector(`#strength-meter`),_=e.querySelector(`#strength-bar`),v=e.querySelector(`#strength-text`),y=e.querySelector(`#auth-password`),b=e.querySelector(`#auth-confirm-password`),x=e.querySelector(`#auth-email`),S=e.querySelector(`#auth-name`),C=e.querySelector(`#toggle-password-btn`),w=e.querySelector(`#auth-submit-btn`),T=e.querySelector(`#auth-alert`),E=e.querySelector(`#auth-form`),D=e.querySelector(`#existing-session-banner`),O=e.querySelector(`#session-user-email`),k=e.querySelector(`#switch-account-btn`);function A(e,t=`error`){T.className=`rounded-xl border px-4 py-3 text-sm ${t===`success`?`border-emerald-200 bg-emerald-50 text-emerald-900`:`border-rose-200 bg-rose-50 text-rose-900`}`,T.textContent=e}function j(){T.className=`hidden`,T.textContent=``}function M(){let e=n===`register`;f.className=`rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer ${e?`text-slate-600 hover:text-slate-900`:`bg-white text-emerald-900 shadow-xs`}`,p.className=`rounded-lg py-2 text-sm font-semibold transition-all cursor-pointer ${e?`bg-white text-emerald-900 shadow-xs`:`text-slate-600 hover:text-slate-900`}`,m.classList.toggle(`hidden`,!e),h.classList.toggle(`hidden`,!e),g.classList.toggle(`hidden`,!e),y.setAttribute(`autocomplete`,e?`new-password`:`current-password`),w.textContent=e?`Create Account`:`Sign In`,j()}function N(){let{label:e,colorClass:t,widthPct:n}=u(y.value);_.className=`h-full transition-all duration-300 rounded-full ${t}`,_.style.width=`${n}%`,v.textContent=e}f.addEventListener(`click`,()=>{n=`login`,M()}),p.addEventListener(`click`,()=>{n=`register`,M(),N()}),C.addEventListener(`click`,()=>{s=!s;let e=s?`text`:`password`;y.type=e,b.type=e,C.textContent=s?`Hide`:`Show`}),y.addEventListener(`input`,()=>{n===`register`&&N()}),k.addEventListener(`click`,async()=>{await o(),D.classList.add(`hidden`)}),E.addEventListener(`submit`,async e=>{e.preventDefault(),j();let r=x.value.trim().toLowerCase(),o=y.value,s=S.value.trim();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r))A(`Please enter a valid email address.`);else if(o.length<8)A(`Password must be at least 8 characters.`);else{if(n===`register`){if(!s){A(`Please enter your name to create an account.`);return}if(o!==b.value){A(`Passwords do not match.`);return}}w.disabled=!0,w.textContent=n===`register`?`Creating account...`:`Signing in...`;try{n===`register`?await i({name:s,email:r,password:o}):await a({email:r,password:o}),window.location.assign(l(t.id))}catch(e){A(e.message||`Authentication failed. Ensure the auth backend is running.`),w.disabled=!1,w.textContent=n===`register`?`Create Account`:`Sign In`}}}),M(),d(D,O)})();