export const linkButton =
    "inline-flex min-h-[38px] items-center justify-center rounded-lg px-2.5 py-1.5 text-sm font-semibold text-primary underline underline-offset-4 decoration-primary/40 transition hover:bg-sage/60 hover:decoration-primary disabled:opacity-50 disabled:cursor-not-allowed";
export const panel =
    "rounded-2xl border border-[#e3dfd4] bg-white p-4 sm:p-6 shadow-sm";
export const action =
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm sm:text-base font-semibold text-white shadow-sm transition hover:bg-secondary active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed";
export const secondaryAction =
    "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-primary/25 bg-white px-4 py-2.5 text-sm font-semibold text-primary transition hover:border-primary hover:bg-sage/60 disabled:opacity-50 disabled:cursor-not-allowed";
export const badge =
    "inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200/80";

const badgeBase =
    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset";

export const statusBadgeStyles = {
    // Volunteer pickup statuses
    available: `${badgeBase} bg-emerald-100 text-emerald-900 ring-emerald-200`,
    claimed: `${badgeBase} bg-amber-100 text-amber-900 ring-amber-200`,
    collected: `${badgeBase} bg-sky-100 text-sky-900 ring-sky-200`,
    delivered: `${badgeBase} bg-indigo-100 text-indigo-900 ring-indigo-200`,
    confirmed: `${badgeBase} bg-emerald-100 text-emerald-900 ring-emerald-300`,
    cancelled: `${badgeBase} bg-rose-100 text-rose-900 ring-rose-200`,
    expired: `${badgeBase} bg-rose-100 text-rose-900 ring-rose-200`,
    return_pending: `${badgeBase} bg-orange-100 text-orange-900 ring-orange-200`,
    returned: `${badgeBase} bg-stone-100 text-stone-800 ring-stone-200`,
    reassigned: `${badgeBase} bg-violet-100 text-violet-900 ring-violet-200`,
    // Home pickup & donation statuses (title-cased)
    Available: `${badgeBase} bg-emerald-100 text-emerald-900 ring-emerald-200`,
    Claimed: `${badgeBase} bg-amber-100 text-amber-900 ring-amber-200`,
    Collected: `${badgeBase} bg-sky-100 text-sky-900 ring-sky-200`,
    Delivered: `${badgeBase} bg-indigo-100 text-indigo-900 ring-indigo-200`,
    Verified: `${badgeBase} bg-emerald-100 text-emerald-900 ring-emerald-300`,
    Scheduled: `${badgeBase} bg-sky-100 text-sky-900 ring-sky-200`,
    Completed: `${badgeBase} bg-emerald-100 text-emerald-900 ring-emerald-300`,
    Cancelled: `${badgeBase} bg-rose-100 text-rose-900 ring-rose-200`,
    Fulfilled: `${badgeBase} bg-emerald-100 text-emerald-900 ring-emerald-300`,
    Pending: `${badgeBase} bg-amber-100 text-amber-900 ring-amber-200`,
    Partial: `${badgeBase} bg-sky-100 text-sky-900 ring-sky-200`,
};

export const urgencyBadgeStyles = {
    High: `${badgeBase} bg-rose-100 text-rose-900 ring-rose-200`,
    Medium: `${badgeBase} bg-amber-100 text-amber-900 ring-amber-200`,
    Low: `${badgeBase} bg-emerald-100 text-emerald-900 ring-emerald-200`,
};

export function getStatusBadge(status) {
    return statusBadgeStyles[status] || badge;
}

export function getUrgencyBadge(priority) {
    return urgencyBadgeStyles[priority] || badge;
}
