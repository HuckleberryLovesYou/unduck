import { bangs, Bang } from "../bang";
import { extensionBangs } from "../extensionBang";
import { CustomBang } from "../components/Settings";

interface ResolvedBang {
    type: "custom" | "extension" | "static";
    tag: string;
    origin: string;
    template: string;
}

let cachedStaticBangMap: Map<string, Bang> | null = null;

function getStaticBangMap(): Map<string, Bang> {
    if (!cachedStaticBangMap) {
        cachedStaticBangMap = new Map<string, Bang>();
        for (const b of bangs) {
            const key = b[0].toLowerCase();
            if (!cachedStaticBangMap.has(key)) {
                cachedStaticBangMap.set(key, b);
            }
        }
    }
    return cachedStaticBangMap;
}

export function isSafeHttpUrl(rawUrl: string): boolean {
    try {
        const parsed = new URL(rawUrl);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

export function stripUnduckParam(rawUrl: string): string {
    try {
        const parsed = new URL(rawUrl);
        parsed.searchParams.delete("unduck");
        return parsed.toString();
    } catch {
        return rawUrl;
    }
}

function resolveBang(tagLower: string, customBangs: CustomBang[]): ResolvedBang | null {
    const customBang = customBangs.find((b) => b.t.toLowerCase() === tagLower);
    if (customBang) {
        const probeUrl = customBang.u.replace(/%s/g, "test");
        if (!isSafeHttpUrl(probeUrl)) return null;
        return {
            type: "custom",
            tag: tagLower,
            origin: new URL(probeUrl).origin,
            template: customBang.u
        };
    }

    const extensionBang = extensionBangs.find((b) => b[0].toLowerCase() === tagLower);
    if (extensionBang) {
        return {
            type: "extension",
            tag: extensionBang[0],
            origin: `https://${extensionBang[2]}`,
            template: extensionBang[3]
        };
    }

    const staticBang = getStaticBangMap().get(tagLower);
    if (staticBang) {
        return {
            type: "static",
            tag: staticBang[0],
            origin: `https://${staticBang[2]}`,
            template: staticBang[3]
        };
    }

    return null;
}

export function getBangRedirectUrl(
    query: string,
    defaultBangTag: string,
    customBangs: CustomBang[] = []
): string | null {
    const match = query.match(/(^|\s)(!\S+)/i);
    const bangCandidate = match ? match[2].slice(1).toLowerCase() : undefined;

    const selectedBang = bangCandidate ? resolveBang(bangCandidate, customBangs) : null;
    const defaultBang =
        resolveBang(defaultBangTag.toLowerCase(), customBangs) ?? resolveBang("g", customBangs);

    const finalBang = selectedBang ?? defaultBang;
    if (!finalBang) return null;

    // Only strip the !tag token when it actually matched a bang; preserve surrounding spacing
    const cleanQuery =
        selectedBang && match
            ? (
                  query.slice(0, match.index) +
                  match[1] +
                  query.slice((match.index ?? 0) + match[0].length)
              )
                  .replace(/\s{2,}/g, " ")
                  .trim()
            : query.trim();

    if (cleanQuery === "") {
        return isSafeHttpUrl(finalBang.origin) ? finalBang.origin : null;
    }

    let redirectUrl: string;
    if (finalBang.type === "custom") {
        redirectUrl = finalBang.template.replace(
            "%s",
            encodeURIComponent(cleanQuery).replace(/%2F/g, "/")
        );
    } else if (finalBang.type === "extension") {
        redirectUrl = finalBang.template.replace("{{{s}}}", encodeURIComponent(cleanQuery));
    } else {
        redirectUrl = finalBang.template.replace(
            "{{{s}}}",
            encodeURIComponent(cleanQuery).replace(/%2F/g, "/")
        );
    }

    return isSafeHttpUrl(redirectUrl) ? redirectUrl : null;
}

export function checkExtensionInstalled(): Promise<boolean> {
    if (typeof document === "undefined") return Promise.resolve(false);
    // Support both dataset marker (v0.1.3+) and legacy hidden div (<= v0.1.2)
    const hasDatasetMarker = document.documentElement?.dataset?.unduckExtension === "1";
    const hasLegacyMarker = !!document.getElementById("__unduck_extension_installed__");
    return Promise.resolve(hasDatasetMarker || hasLegacyMarker);
}

export function openRedirectUrl(url: string, openInNewTab: boolean = false): void {
    if (!isSafeHttpUrl(url)) return;
    if (openInNewTab) {
        const opened = window.open(url, "_blank", "noopener,noreferrer");
        if (!opened) {
            window.location.replace(url);
        }
    } else {
        window.location.replace(url);
    }
}

export function handleRedirect(
    query: string,
    defaultBang: string,
    customBangs: CustomBang[],
    setNeedsExtension: (val: boolean) => void,
    setPendingRedirect: (url: string | null) => void,
    openInNewTab: boolean = false
) {
    const redirectUrl = getBangRedirectUrl(query, defaultBang, customBangs);
    if (!redirectUrl || !isSafeHttpUrl(redirectUrl)) return;

    const executeRedirect = (url: string) => openRedirectUrl(url, openInNewTab);

    let hasUnduckParam = false;
    try {
        hasUnduckParam = new URL(redirectUrl).searchParams.has("unduck");
    } catch {
        hasUnduckParam = false;
    }

    if (hasUnduckParam) {
        // Always check extension presence first so installing later restores autofill
        checkExtensionInstalled().then((isInstalled) => {
            if (isInstalled) {
                executeRedirect(redirectUrl);
                return;
            }

            const skipCheck = localStorage.getItem("unduck-skip-extension-check") === "true";
            if (skipCheck) {
                executeRedirect(stripUnduckParam(redirectUrl));
                return;
            }

            setPendingRedirect(redirectUrl);
            setNeedsExtension(true);
        });
    } else {
        executeRedirect(redirectUrl);
    }
}

export function parseVersion(version: string) {
    const match = version.match(/^v?(\d+)\.(\d+)\.(\d+)$/);
    if (!match) return { major: 0, minor: 0, patch: 0 };
    return {
        major: parseInt(match[1], 10),
        minor: parseInt(match[2], 10),
        patch: parseInt(match[3], 10)
    };
}

export function isMajorOrMinorUpdate(oldVersion: string, newVersion: string): boolean {
    const oldV = parseVersion(oldVersion);
    const newV = parseVersion(newVersion);

    if (newV.major > oldV.major) return true;
    if (newV.major === oldV.major && newV.minor > oldV.minor) return true;

    return false;
}

export type BrowserType = "chrome" | "firefox" | "unsupported";

export function getBrowserType(): BrowserType {
    if (typeof navigator === "undefined") return "chrome";

    const userAgent = navigator.userAgent.toLowerCase();

    // iOS browsers all use WebKit and cannot install desktop browser extensions
    if (/iphone|ipad|ipod/.test(userAgent)) {
        return "unsupported";
    }

    if (userAgent.includes("firefox")) {
        return "firefox";
    }

    // Safari (desktop) without Chrome/Chromium/Edge tokens
    if (
        userAgent.includes("safari") &&
        !userAgent.includes("chrome") &&
        !userAgent.includes("chromium") &&
        !userAgent.includes("edg")
    ) {
        return "unsupported";
    }

    if (
        userAgent.includes("chrome") ||
        userAgent.includes("chromium") ||
        userAgent.includes("edg")
    ) {
        return "chrome";
    }

    return "unsupported";
}
