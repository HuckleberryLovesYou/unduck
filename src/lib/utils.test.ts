import { describe, expect, test } from "bun:test";
import {
    checkExtensionInstalled,
    getBangRedirectUrl,
    getBrowserType,
    isMajorOrMinorUpdate,
    isSafeHttpUrl,
    openRedirectUrl,
    parseVersion,
    stripUnduckParam
} from "./utils";
import { bangs } from "../bang";

describe("URL safety and unduck param helpers", () => {
    test("isSafeHttpUrl allows http/https and rejects javascript/data schemes", () => {
        expect(isSafeHttpUrl("https://example.com/search?q=test")).toBe(true);
        expect(isSafeHttpUrl("http://example.com")).toBe(true);
        expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
        expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
        expect(isSafeHttpUrl("not a url")).toBe(false);
    });

    test("stripUnduckParam removes only unduck and preserves other query parameters", () => {
        expect(stripUnduckParam("https://gemini.google.com/app?foo=1&unduck=hello&bar=2")).toBe(
            "https://gemini.google.com/app?foo=1&bar=2"
        );
        expect(stripUnduckParam("https://gemini.google.com/app?unduck=hello")).toBe(
            "https://gemini.google.com/app"
        );
    });

    test("openRedirectUrl falls back to location.replace when popup is blocked", () => {
        const originalWindow = globalThis.window;
        let replacedUrl = "";
        Object.defineProperty(globalThis, "window", {
            value: {
                open: () => null,
                location: {
                    replace: (url: string) => {
                        replacedUrl = url;
                    }
                }
            },
            configurable: true
        });
        try {
            openRedirectUrl("https://example.com/search?q=test", true);
            expect(replacedUrl).toBe("https://example.com/search?q=test");
        } finally {
            Object.defineProperty(globalThis, "window", {
                value: originalWindow,
                configurable: true
            });
        }
    });

    test("checkExtensionInstalled detects both dataset marker and legacy div marker", async () => {
        const originalDocument = globalThis.document;

        Object.defineProperty(globalThis, "document", {
            value: {
                documentElement: { dataset: { unduckExtension: "1" } },
                getElementById: () => null
            },
            configurable: true
        });
        expect(await checkExtensionInstalled()).toBe(true);

        Object.defineProperty(globalThis, "document", {
            value: {
                documentElement: { dataset: {} },
                getElementById: (id: string) =>
                    id === "__unduck_extension_installed__" ? {} : null
            },
            configurable: true
        });
        expect(await checkExtensionInstalled()).toBe(true);

        Object.defineProperty(globalThis, "document", {
            value: {
                documentElement: { dataset: {} },
                getElementById: () => null
            },
            configurable: true
        });
        expect(await checkExtensionInstalled()).toBe(false);

        Object.defineProperty(globalThis, "document", {
            value: originalDocument,
            configurable: true
        });
    });
});

describe("getBangRedirectUrl", () => {
    test("redirects standard bangs with query and preserves slashes", () => {
        expect(getBangRedirectUrl("!g hello/world", "g")).toBe(
            "https://www.google.com/search?q=hello/world&udm=14"
        );
    });

    test("falls back to default bang when no bang is present", () => {
        expect(getBangRedirectUrl("rust traits", "g")).toBe(
            "https://www.google.com/search?q=rust%20traits&udm=14"
        );
    });

    test("redirects to root domain when only a standard bang is given", () => {
        expect(getBangRedirectUrl("!gh", "g")).toBe("https://github.com");
    });

    test("resolves mixed-case static bangs and uppercase custom tags case-insensitively", () => {
        expect(getBangRedirectUrl("!bangpeople test", "g")).toBe("https://pipl.com/search/?q=test");
        const custom = [{ t: "MYGH", u: "https://custom.example.com/?q=%s", c: "Custom GH" }];
        expect(getBangRedirectUrl("!mygh signals", "g", custom)).toBe(
            "https://custom.example.com/?q=signals"
        );
        expect(getBangRedirectUrl("!MYGH", "g", custom)).toBe("https://custom.example.com");
    });

    test("blocks unsafe non-http(s) custom bang URLs", () => {
        const unsafeCustom = [{ t: "xss", u: "javascript:alert(%s)", c: "Bad" }];
        expect(getBangRedirectUrl("!xss 1", "g", unsafeCustom)).toBe(
            "https://www.google.com/search?q=!xss%201&udm=14"
        );
        expect(getBangRedirectUrl("hello", "xss", unsafeCustom)).toBe(
            "https://www.google.com/search?q=hello&udm=14"
        );
    });

    test("resolves custom and extension bangs as defaultBang", () => {
        expect(getBangRedirectUrl("explain signals", "gem")).toBe(
            "https://gemini.google.com/app?unduck=explain%20signals"
        );
        const custom = [{ t: "mysearch", u: "https://search.example.com/find?q=%s" }];
        expect(getBangRedirectUrl("hello", "mysearch", custom)).toBe(
            "https://search.example.com/find?q=hello"
        );
        expect(getBangRedirectUrl("!mysearch", "mysearch", custom)).toBe(
            "https://search.example.com"
        );
    });

    test("does not strip unmatched !tokens or mid-word exclamation marks, and keeps spacing for mid-query bangs", () => {
        expect(getBangRedirectUrl("css !important", "g")).toBe(
            "https://www.google.com/search?q=css%20!important&udm=14"
        );
        expect(getBangRedirectUrl("!important", "g")).toBe(
            "https://www.google.com/search?q=!important&udm=14"
        );
        expect(getBangRedirectUrl("foo!bar", "g")).toBe(
            "https://www.google.com/search?q=foo!bar&udm=14"
        );
        expect(getBangRedirectUrl("foo !g bar", "g")).toBe(
            "https://www.google.com/search?q=foo%20bar&udm=14"
        );
    });

    test("resolves extension bangs with and without query", () => {
        expect(getBangRedirectUrl("!gem explain preact", "g")).toBe(
            "https://gemini.google.com/app?unduck=explain%20preact"
        );
        expect(getBangRedirectUrl("!cop", "g")).toBe("https://copilot.microsoft.com");
    });

    test("prioritizes custom bangs over static and extension bangs", () => {
        const custom = [{ t: "gh", u: "https://custom.example.com/?q=%s", c: "Custom GH" }];
        expect(getBangRedirectUrl("!gh signals", "g", custom)).toBe(
            "https://custom.example.com/?q=signals"
        );
    });

    test("synced map bangs all use Google Maps search path", () => {
        expect(getBangRedirectUrl("!gm berlin", "g")).toBe("https://google.com/maps/search/berlin");
        expect(getBangRedirectUrl("!gmaps berlin", "g")).toBe(
            "https://google.com/maps/search/berlin"
        );
        expect(getBangRedirectUrl("!maps berlin", "g")).toBe(
            "https://google.com/maps/search/berlin"
        );
    });
});

describe("bang.ts data integrity", () => {
    test("has no duplicate tags, no untrimmed URLs, and includes {{{s}}} in every template", () => {
        const seen = new Set<string>();
        for (const [tag, , , url] of bangs) {
            expect(seen.has(tag)).toBe(false);
            seen.add(tag);
            expect(url).toBe(url.trim());
            expect(url.includes("{{{s}}}")).toBe(true);
        }
    });
});

describe("getBrowserType", () => {
    const originalNavigator = globalThis.navigator;

    const withUserAgent = (ua: string, fn: () => void) => {
        Object.defineProperty(globalThis, "navigator", {
            value: { userAgent: ua },
            configurable: true
        });
        try {
            fn();
        } finally {
            Object.defineProperty(globalThis, "navigator", {
                value: originalNavigator,
                configurable: true
            });
        }
    };

    test("detects Firefox, Chromium, and unsupported browsers", () => {
        withUserAgent(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:135.0) Gecko/20100101 Firefox/135.0",
            () => {
                expect(getBrowserType()).toBe("firefox");
            }
        );
        withUserAgent(
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/134.0.0.0 Safari/537.36",
            () => {
                expect(getBrowserType()).toBe("chrome");
            }
        );
        withUserAgent(
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
            () => {
                expect(getBrowserType()).toBe("unsupported");
            }
        );
        withUserAgent(
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
            () => {
                expect(getBrowserType()).toBe("unsupported");
            }
        );
    });
});

describe("version helpers", () => {
    test("parses semver strings and detects major/minor updates", () => {
        expect(parseVersion("v0.4.2")).toEqual({ major: 0, minor: 4, patch: 2 });
        expect(isMajorOrMinorUpdate("v0.4.1", "v0.4.2")).toBe(false);
        expect(isMajorOrMinorUpdate("v0.4.2", "v0.5.0")).toBe(true);
        expect(isMajorOrMinorUpdate("v0.4.2", "v1.0.0")).toBe(true);
    });
});
