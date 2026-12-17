import"./authSession-COEU4tBD.js";import{c as e,i as t,s as n,t as r}from"./maintenanceApi-C-BmZhnO.js";var i=`/NavomeshHackathon/`;function a(e){let t=new URL(i,window.location.origin);return t.searchParams.set(`tab`,`maintenance-tracking`),e&&t.searchParams.set(`payment`,e),t.toString()}function o(e){return String(e??``).replace(/&/g,`&amp;`).replace(/</g,`&lt;`).replace(/>/g,`&gt;`).replace(/"/g,`&quot;`)}(function(){let i=document.querySelector(`#stripe-checkout-app`),s=t();if(!s){i.innerHTML=`
      <div class="min-h-screen flex items-center justify-center p-4">
        <div class="max-w-md w-full rounded-3xl bg-white border border-slate-200 p-8 text-center space-y-4 shadow-sm">
          <h1 class="text-xl font-bold text-slate-900">No Pending Maintenance Booking</h1>
          <p class="text-sm text-slate-600">Select a tree and maintenance services from Maintenance Tracking first.</p>
          <a
            href="${a()}"
            class="inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 transition-colors"
          >
            Back to Maintenance Tracking
          </a>
        </div>
      </div>
    `;return}let c=s.activityTypes.map(t=>{let r=e(t);return`
        <div class="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 last:border-b-0">
          <div>
            <p class="text-sm font-semibold text-slate-900">${o(r.label)}</p>
            <p class="text-xs text-slate-500">${o(r.description)}</p>
          </div>
          <span class="text-sm font-semibold text-slate-900 tabular-nums">${n(r.priceCents)}</span>
        </div>
      `}).join(``);i.innerHTML=`
    <div class="min-h-screen flex items-center justify-center px-4 py-10">
      <div class="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-3xl overflow-hidden shadow-xl border border-slate-200 bg-white view-enter">
        <!-- Left: Booking Summary -->
        <div class="bg-slate-900 text-white p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div class="space-y-6">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2.5">
                <span class="rounded-lg bg-indigo-500 px-2.5 py-1 text-xs font-bold tracking-wide uppercase">Stripe</span>
                <span class="text-sm font-semibold text-slate-200">Maintenance Booking</span>
              </div>
              <span class="rounded-full bg-amber-400/20 text-amber-200 px-2.5 py-0.5 text-[11px] font-semibold">Preview Mode</span>
            </div>

            <div>
              <p class="text-xs uppercase tracking-wider text-slate-400">Total Scheduled Payment</p>
              <p class="mt-1 text-4xl font-extrabold tabular-nums">${n(s.amountCents)}</p>
            </div>

            <div class="rounded-2xl bg-slate-800/80 p-4 space-y-2 text-xs">
              <div class="flex justify-between gap-2">
                <span class="text-slate-400">Tree</span>
                <span class="font-semibold text-white">${o(s.treeSpecies)}</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-slate-400">Scheduled Date</span>
                <span class="font-semibold text-emerald-300">${o(s.scheduledDate)}</span>
              </div>
              ${s.notes?`<div class="pt-1 border-t border-slate-700 text-slate-300">Notes: ${o(s.notes)}</div>`:``}
            </div>

            <div class="rounded-2xl bg-white text-slate-900 p-4">
              ${c}
            </div>
          </div>

          <div class="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-100">
            <strong class="font-semibold text-amber-300">No Cancellations Policy:</strong>
            Once confirmed, scheduled maintenance payments are final and cannot be cancelled or refunded.
          </div>
        </div>

        <!-- Right: Payment Form -->
        <div class="p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div class="space-y-5">
            <div>
              <h1 class="text-xl font-bold text-slate-900">Complete Payment</h1>
              <p class="text-xs text-slate-500 mt-1">
                Preview checkout (connects automatically to live Stripe when <code class="font-mono">POST /api/payments/create-checkout-session</code> is active).
              </p>
            </div>

            <div id="checkout-error" class="hidden rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"></div>

            <form id="stripe-preview-form" class="space-y-4">
              <div class="space-y-1.5">
                <label for="card-holder" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">Cardholder Name</label>
                <input
                  id="card-holder"
                  type="text"
                  required
                  value="Cashton Nadar"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div class="space-y-1.5">
                <label for="card-number" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">Test Card Number</label>
                <input
                  id="card-number"
                  type="text"
                  required
                  value="4242 4242 4242 4242"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-1.5">
                  <label for="card-expiry" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">Expiry</label>
                  <input
                    id="card-expiry"
                    type="text"
                    required
                    value="12/28"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
                <div class="space-y-1.5">
                  <label for="card-cvc" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">CVC</label>
                  <input
                    id="card-cvc"
                    type="text"
                    required
                    value="424"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
              </div>

              <label class="flex items-start gap-2.5 text-xs text-slate-600 pt-1 cursor-pointer">
                <input id="agree-no-cancel" type="checkbox" required class="mt-0.5 rounded border-slate-300 text-indigo-600" />
                <span>I understand this scheduled maintenance booking is final and has <strong>no cancellations</strong>.</span>
              </label>

              <button
                type="submit"
                id="pay-now-btn"
                class="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-60"
              >
                Pay ${n(s.amountCents)} &amp; Schedule
              </button>
            </form>
          </div>

          <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <a href="${a()}" class="font-medium text-slate-600 hover:text-slate-900">&larr; Back to Maintenance</a>
            <span>SSL Encrypted</span>
          </div>
        </div>
      </div>
    </div>
  `;let l=i.querySelector(`#stripe-preview-form`),u=i.querySelector(`#pay-now-btn`),d=i.querySelector(`#checkout-error`);l.addEventListener(`submit`,e=>{if(e.preventDefault(),d.classList.add(`hidden`),!i.querySelector(`#agree-no-cancel`).checked)d.textContent=`Please acknowledge the no-cancellation policy before paying.`,d.classList.remove(`hidden`);else{u.disabled=!0,u.textContent=`Confirming payment...`;try{r(),window.location.assign(a(`scheduled`))}catch(e){d.textContent=e.message,d.classList.remove(`hidden`),u.disabled=!1,u.textContent=`Pay ${n(s.amountCents)} & Schedule`}}})})();