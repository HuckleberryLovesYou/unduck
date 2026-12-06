import { useState, useEffect } from "preact/hooks";
import { Home } from "./components/Home";
import { SearchBar } from "./components/SearchBar";
import { CustomBang } from "./components/Settings";
import { PrivacyPolicy } from "./components/PrivacyPolicy";
import { PrivacyPolicyExtension } from "./components/PrivacyPolicyExtension";
import { ExtensionRequiredModal } from "./components/ExtensionRequiredModal";
import { Sidebar } from "./components/Sidebar";
import { ChangedBangs } from "./components/ChangedBangs";
import { Bangs } from "./components/Bangs";
import {
    handleRedirect,
    checkExtensionInstalled,
    stripUnduckParam,
    isSafeHttpUrl,
    openRedirectUrl
} from "./lib/utils";

export function App() {
    const [route, setRoute] = useState(window.location.pathname);

    // Settings State
    const [openInNewTab, setOpenInNewTab] = useState(
        () => localStorage.getItem("openInNewTab") === "true"
    );
    const [defaultBang, setDefaultBang] = useState(
        () => localStorage.getItem("default-bang") || "g"
    );
    const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");
    const [customBangs, setCustomBangs] = useState<CustomBang[]>(() => {
        try {
            const stored = localStorage.getItem("custom-bangs");
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    });

    // Extension State
    const [needsExtension, setNeedsExtension] = useState(false);
    const [pendingRedirect, setPendingRedirect] = useState<string | null>(null);
    const [dontShowAgain, setDontShowAgain] = useState(false);
    const [skipExtensionCheck, setSkipExtensionCheck] = useState(
        () => localStorage.getItem("unduck-skip-extension-check") === "true"
    );

    // Tracks if we have already verified the extension is present in this session
    // Initializing with false implies we must check before trusting.
    // However, for speed, checking on every redirect is what was requested.

    // Save Settings
    useEffect(() => {
        localStorage.setItem("openInNewTab", openInNewTab.toString());
    }, [openInNewTab]);

    useEffect(() => {
        localStorage.setItem("default-bang", defaultBang);
    }, [defaultBang]);

    useEffect(() => {
        localStorage.setItem("theme", theme);
        const applyTheme = () => {
            let effectiveTheme = theme;
            if (theme === "system") {
                effectiveTheme = window.matchMedia("(prefers-color-scheme: dark)").matches
                    ? "dark"
                    : "light";
            }
            document.documentElement.setAttribute("data-theme", effectiveTheme);
        };

        applyTheme();

        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
        const handleChange = () => {
            if (theme === "system") applyTheme();
        };

        mediaQuery.addEventListener("change", handleChange);
        return () => mediaQuery.removeEventListener("change", handleChange);
    }, [theme]);

    useEffect(() => {
        localStorage.setItem("custom-bangs", JSON.stringify(customBangs));
    }, [customBangs]);

    useEffect(() => {
        localStorage.setItem("unduck-skip-extension-check", skipExtensionCheck.toString());
    }, [skipExtensionCheck]);

    // Routing & Redirect Logic
    useEffect(() => {
        const handlePopState = () => {
            setRoute(window.location.pathname);
        };
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, []);

    const url = new URL(window.location.href);
    const query = url.searchParams.get("q")?.trim();

    // Handle Redirects
    useEffect(() => {
        if (!query) return;

        handleRedirect(
            query,
            defaultBang,
            customBangs,
            setNeedsExtension,
            setPendingRedirect,
            false // openInNewTab is handled by browser if using URL bar, but we pass false here
        );
    }, [query, defaultBang, customBangs]);

    if (query && !needsExtension) {
        // If query exists and we aren't showing the modal, we are redirecting (returning null) or waiting for async check
        return null;
    }

    const closeExtensionModal = () => {
        setNeedsExtension(false);
        setPendingRedirect(null);
        setDontShowAgain(false);
        if (query) {
            window.history.replaceState({}, "", window.location.pathname);
        }
    };

    const skipRedirect = () => {
        if (!pendingRedirect) return;
        if (dontShowAgain) {
            setSkipExtensionCheck(true);
            localStorage.setItem("unduck-skip-extension-check", "true");
        }
        const cleanUrl = stripUnduckParam(pendingRedirect);
        const newTab = !query && route.startsWith("/searchbar") && openInNewTab;
        if (newTab) {
            closeExtensionModal();
        }
        openRedirectUrl(cleanUrl, newTab);
    };

    const retryRedirect = async () => {
        if (!pendingRedirect) return;
        const isInstalled = await checkExtensionInstalled();
        if (isInstalled && isSafeHttpUrl(pendingRedirect)) {
            const target = pendingRedirect;
            const newTab = !query && route.startsWith("/searchbar") && openInNewTab;
            if (newTab) {
                closeExtensionModal();
            }
            openRedirectUrl(target, newTab);
        } else {
            // Reload so Chromium MV3 injects the newly installed content script
            window.location.reload();
        }
    };

    if (query && needsExtension && pendingRedirect) {
        return (
            <ExtensionRequiredModal
                onSkip={skipRedirect}
                onRetry={retryRedirect}
                onClose={closeExtensionModal}
                dontShowAgain={dontShowAgain}
                setDontShowAgain={setDontShowAgain}
            />
        );
    }

    let content;
    if (route.startsWith("/searchbar")) {
        content = (
            <SearchBar
                openInNewTab={openInNewTab}
                defaultBang={defaultBang}
                customBangs={customBangs}
                setNeedsExtension={setNeedsExtension}
                setPendingRedirect={setPendingRedirect}
            />
        );
    } else if (route === "/privacy-policy") {
        content = <PrivacyPolicy />;
    } else if (route === "/privacy-policy-extension") {
        content = <PrivacyPolicyExtension />;
    } else if (route === "/changed-bangs") {
        content = <ChangedBangs />;
    } else if (route === "/bangs") {
        content = <Bangs customBangs={customBangs} />;
    } else {
        content = <Home />;
    }

    return (
        <div className="app-container">
            <Sidebar
                openInNewTab={openInNewTab}
                setOpenInNewTab={setOpenInNewTab}
                defaultBang={defaultBang}
                setDefaultBang={setDefaultBang}
                customBangs={customBangs}
                setCustomBangs={setCustomBangs}
                theme={theme}
                setTheme={setTheme}
                skipExtensionCheck={skipExtensionCheck}
                setSkipExtensionCheck={setSkipExtensionCheck}
            />
            <main>{content}</main>
            {needsExtension && pendingRedirect && (
                <ExtensionRequiredModal
                    onSkip={skipRedirect}
                    onRetry={retryRedirect}
                    onClose={closeExtensionModal}
                    dontShowAgain={dontShowAgain}
                    setDontShowAgain={setDontShowAgain}
                />
            )}
        </div>
    );
}
