"use strict";
// Website API helpers — ported from the website's src/lib/offers.ts.
// The mobile app talks to the SAME public endpoints the website's own
// pages use (OffersView, scan page), so list/claim behaviour matches.
Object.defineProperty(exports, "__esModule", { value: true });
exports.SITE_URL = void 0;
exports.offerScanUrl = offerScanUrl;
exports.parseOfferScanPayload = parseOfferScanPayload;
exports.formatCooldownArabic = formatCooldownArabic;
exports.formatNextClaimArabic = formatNextClaimArabic;
// Live website origin (same default as the website's NEXT_PUBLIC_SITE_URL).
exports.SITE_URL = 'https://port-said-hub.site';
/** Static QR-scan URL of an offer — the payload every merchant QR encodes. */
function offerScanUrl(offerId) {
    return `${exports.SITE_URL}/scan/${offerId}`;
}
/**
 * Extract an offer id from a scanned QR payload.
 * Accepts the full scan URL or the bare offer id — same rules as the
 * website's parseOfferScanPayload.
 */
function parseOfferScanPayload(text) {
    const t = (text || '').trim();
    if (!t)
        return null;
    try {
        const url = new URL(t);
        const m = url.pathname.match(/^\/scan\/([A-Za-z0-9-]+)\/?$/);
        if (m)
            return m[1];
    }
    catch {
        // Not a URL — try it as a bare id.
    }
    if (/^[A-Za-z0-9-]{8,64}$/.test(t))
        return t;
    return null;
}
/** Claim-cooldown rule as Arabic text: 0 = no limit, 24 = once a day, 48 = every two days. */
function formatCooldownArabic(hours) {
    if (!hours || hours <= 0)
        return '';
    if (hours === 24)
        return 'مرة واحدة في اليوم';
    if (hours === 48)
        return 'مرة كل يومين';
    if (hours % 24 === 0)
        return `مرة كل ${hours / 24} أيام`;
    return `مرة كل ${hours} ساعة`;
}
/** Next-claim time in Cairo time, Arabic. */
function formatNextClaimArabic(iso) {
    try {
        return new Date(iso).toLocaleString('ar-EG', {
            timeZone: 'Africa/Cairo',
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
        });
    }
    catch {
        return iso;
    }
}
