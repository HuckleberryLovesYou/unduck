import { Bang } from "./bang";

export const extensionBangs: Bang[] = [
    ["gem", "Gemini", "gemini.google.com", "https://gemini.google.com/app?unduck={{{s}}}"],
    [
        "docs",
        "Documentation",
        "docs.timmatheis.com",
        "https://docs.timmatheis.com/Home?unduck={{{s}}}"
    ],
    ["cop", "Copilot", "copilot.microsoft.com", "https://copilot.microsoft.com?unduck={{{s}}}"]
];
