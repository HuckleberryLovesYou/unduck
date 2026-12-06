import { describe, expect, test } from "bun:test";
import {
    getPreparedStaticBangs,
    getRelevanceScore,
    prepareCustomBangs,
    prepareExtensionBangs,
    prepareStaticBangs,
    searchBangs
} from "./searchUtils";
import { extensionBangs } from "../extensionBang";
import { bangs } from "../bang";

describe("searchUtils", () => {
    const staticPrepared = prepareStaticBangs(bangs.slice(0, 200));
    const extPrepared = prepareExtensionBangs(extensionBangs);
    const customPrepared = prepareCustomBangs([
        { t: "!mygh", u: "https://github.com/search?q=%s", c: "My GitHub" }
    ]);
    const combined = [...extPrepared, ...customPrepared, ...staticPrepared];

    test("prepareCustomBangs strips leading exclamation mark and extracts hostname", () => {
        expect(customPrepared[0].tag).toBe("mygh");
        expect(customPrepared[0].domain).toBe("github.com");
    });

    test("excludes URL template from searchableString and caches static bangs", () => {
        const googlePrepared = prepareStaticBangs([
            ["g", "Google", "www.google.com", "https://www.google.com/search?q={{{s}}}&udm=14"]
        ]);
        expect(googlePrepared[0].searchableString).toBe("g google www.google.com");
        expect(searchBangs(googlePrepared, "udm=14")).toEqual([]);
        expect(getPreparedStaticBangs()).toBe(getPreparedStaticBangs());
    });

    test("prioritizes exact tag match and custom/extension bangs", () => {
        const results = searchBangs(combined, "!gem", 5);
        expect(results[0].tag).toBe("gem");
        expect(results[0].type).toBe("extension");

        const customResults = searchBangs(combined, "mygh", 5);
        expect(customResults[0].tag).toBe("mygh");
        expect(customResults[0].type).toBe("custom");
    });

    test("ranks exact tag higher than partial matches", () => {
        const exact = getRelevanceScore(
            {
                tag: "ai",
                name: "ChatGPT",
                domain: "chatgpt.com",
                category: "",
                type: "static",
                searchableString: "ai chatgpt chatgpt.com",
                tagLower: "ai",
                nameLower: "chatgpt",
                domainLower: "chatgpt.com"
            },
            "ai"
        );
        const partial = getRelevanceScore(
            {
                tag: "aids",
                name: "AIDSinfo",
                domain: "aidsinfo.nih.gov",
                category: "",
                type: "static",
                searchableString: "aids aidsinfo aidsinfo.nih.gov",
                tagLower: "aids",
                nameLower: "aidsinfo",
                domainLower: "aidsinfo.nih.gov"
            },
            "ai"
        );
        expect(exact).toBeGreaterThan(partial);
    });

    test("respects result limit", () => {
        expect(searchBangs(combined, "", 3).length).toBe(3);
    });
});
