import { JSX } from "preact";
import { useState, useEffect, useRef } from "preact/hooks";
import { InfoIcon } from "./InfoIcon";
import { isSafeHttpUrl } from "../lib/utils";

export interface CustomBang {
    t: string; // tag
    u: string; // url
    c?: string; // category/name
}

interface SettingsProps {
    isOpen: boolean;
    onClose: () => void;
    openInNewTab: boolean;
    setOpenInNewTab: (value: boolean) => void;
    defaultBang: string;
    setDefaultBang: (value: string) => void;
    customBangs: CustomBang[];
    setCustomBangs: (bangs: CustomBang[]) => void;
    theme: string;
    setTheme: (val: string) => void;
    skipExtensionCheck: boolean;
    setSkipExtensionCheck: (value: boolean) => void;
}

export function Settings({
    isOpen,
    onClose,
    openInNewTab,
    setOpenInNewTab,
    defaultBang,
    setDefaultBang,
    customBangs,
    setCustomBangs,
    theme,
    setTheme,
    skipExtensionCheck,
    setSkipExtensionCheck
}: SettingsProps) {
    const [localDefaultBang, setLocalDefaultBang] = useState("!" + defaultBang);
    const [defaultBangError, setDefaultBangError] = useState("");
    const [customBangError, setCustomBangError] = useState("");
    const [isTooltipOpen, setIsTooltipOpen] = useState(false);
    const [showToast, setShowToast] = useState(false);
    const [toastMessage, setToastMessage] = useState("Settings saved");

    // Custom Bang Form State
    const [cbTag, setCbTag] = useState("!");
    const [cbUrl, setCbUrl] = useState("");
    const [cbName, setCbName] = useState("");

    useEffect(() => {
        if (isOpen) {
            setLocalDefaultBang("!" + defaultBang);
            setDefaultBangError("");
            setCustomBangError("");
            setIsTooltipOpen(false);
        }
    }, [defaultBang, isOpen]);

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (isTooltipOpen) {
                    setIsTooltipOpen(false);
                } else {
                    onClose();
                }
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, isTooltipOpen, onClose]);

    const toastTimeoutRef = useRef<number | null>(null);

    // Toast Helper
    const triggerToast = (msg: string = "Settings saved") => {
        if (toastTimeoutRef.current) {
            clearTimeout(toastTimeoutRef.current);
            toastTimeoutRef.current = null;
        }
        setShowToast(false);

        // Small timeout to allow CSS transition/animation to reset
        setTimeout(() => {
            setToastMessage(msg);
            setShowToast(true);
            toastTimeoutRef.current = window.setTimeout(() => {
                setShowToast(false);
            }, 2000);
        }, 50);
    };

    const validateAndSetDefaultBang = (rawValue: string) => {
        setLocalDefaultBang(rawValue);

        if (!rawValue.startsWith("!")) {
            setDefaultBangError("Must start with !");
            return;
        }

        const tag = rawValue.substring(1);
        const trimmed = tag.trim().toLowerCase();

        if (!trimmed) {
            setDefaultBangError("!Bang tag cannot be empty");
            return;
        }

        setDefaultBangError("");
        setDefaultBang(trimmed);
    };

    const handleCbTagInput = (e: JSX.TargetedInputEvent<HTMLInputElement>) => {
        let val = e.currentTarget.value;
        if (!val.startsWith("!")) val = "!" + val;
        setCbTag(val);
        setCustomBangError("");
    };

    const addCustomBang = (e: Event) => {
        e.preventDefault();
        const tag = cbTag.replace(/^!/, "").trim().toLowerCase();
        if (!tag || !cbUrl) {
            setCustomBangError("Both tag and URL are required.");
            return;
        }

        if (/\s/.test(tag)) {
            setCustomBangError("Bang tag cannot contain spaces.");
            return;
        }

        const trimmedUrl = cbUrl.trim();
        if (!isSafeHttpUrl(trimmedUrl.replace(/%s/g, "test"))) {
            setCustomBangError("URL must start with http:// or https://");
            return;
        }

        if (customBangs.some((b) => b.t.toLowerCase() === tag)) {
            setCustomBangError("Bang tag already exists!");
            return;
        }

        setCustomBangError("");
        setCustomBangs([...customBangs, { t: tag, u: trimmedUrl, c: cbName.trim() }]);
        setCbTag("!");
        setCbUrl("");
        setCbName("");
        triggerToast("Bang added");
    };

    const removeCustomBang = (tag: string) => {
        setCustomBangs(customBangs.filter((b) => b.t.toLowerCase() !== tag.toLowerCase()));
        triggerToast("Bang removed");
    };

    const handleToggle = (e: JSX.TargetedEvent<HTMLInputElement, Event>) => {
        setOpenInNewTab(e.currentTarget.checked);
        triggerToast("Setting saved");
    };

    const handleSkipExtensionToggle = (e: JSX.TargetedEvent<HTMLInputElement, Event>) => {
        setSkipExtensionCheck(e.currentTarget.checked);
        triggerToast("Setting saved");
    };

    return (
        <>
            {isOpen && (
                <div className="settings-overlay" onClick={onClose} style={{ display: "block" }}>
                    <div
                        className="settings-popup"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="settings-modal-title"
                        onClick={(e) => e.stopPropagation()}
                        style={{ display: "block" }}
                    >
                        <div className="settings-popup-header">
                            <h2 id="settings-modal-title">Settings</h2>
                            <button
                                className="settings-close"
                                onClick={onClose}
                                aria-label="Close settings"
                            >
                                ×
                            </button>
                        </div>
                        {/* ... existing content ... */}
                        <div className="settings-popup-content">
                            <div className="settings-item">
                                <div
                                    className="settings-input-row"
                                    style={{ justifyContent: "space-between" }}
                                >
                                    <label className="settings-label-inline" htmlFor="theme-select">
                                        Theme
                                    </label>
                                    <select
                                        id="theme-select"
                                        className="settings-input-inline"
                                        value={theme}
                                        onChange={(e) => {
                                            setTheme(e.currentTarget.value);
                                            triggerToast("Theme saved");
                                        }}
                                        style={{
                                            flex: "0 0 auto",
                                            width: "150px",
                                            cursor: "pointer"
                                        }}
                                    >
                                        <option value="dark">Dark</option>
                                        <option value="light">Light</option>
                                        <option value="system">System</option>
                                    </select>
                                </div>
                            </div>

                            <div className="settings-item">
                                <label className="settings-toggle">
                                    <input
                                        type="checkbox"
                                        checked={openInNewTab}
                                        onChange={handleToggle}
                                    />
                                    <span className="settings-toggle-slider"></span>
                                    <span className="settings-toggle-label">
                                        Open searches in a new tab
                                    </span>
                                </label>
                            </div>

                            <div className="settings-item">
                                <label className="settings-toggle">
                                    <input
                                        type="checkbox"
                                        checked={skipExtensionCheck}
                                        onChange={handleSkipExtensionToggle}
                                    />
                                    <span className="settings-toggle-slider"></span>
                                    <span className="settings-toggle-label">
                                        Skip extension required prompt
                                    </span>
                                </label>
                            </div>

                            <div className="settings-item">
                                <div className="settings-input-row">
                                    <label
                                        className="settings-label-inline"
                                        htmlFor="default-bang-input"
                                    >
                                        Default !Bang
                                    </label>
                                    <input
                                        type="text"
                                        id="default-bang-input"
                                        className="settings-input-inline"
                                        value={localDefaultBang}
                                        onInput={(e) =>
                                            validateAndSetDefaultBang(e.currentTarget.value)
                                        }
                                        onBlur={() => !defaultBangError && triggerToast()}
                                        placeholder="!g"
                                        maxLength={50}
                                    />
                                </div>
                                {defaultBangError && (
                                    <div
                                        className="settings-error"
                                        style={{
                                            display: "block",
                                            color: "var(--error-color, #ff4444)",
                                            marginTop: "4px"
                                        }}
                                    >
                                        {defaultBangError}
                                    </div>
                                )}
                                <div className="settings-input-hint">
                                    Enter a !Bang tag to use when no !Bang is specified
                                </div>
                            </div>

                            <div className="settings-item">
                                <div
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        marginBottom: "12px",
                                        gap: "8px"
                                    }}
                                >
                                    <h3
                                        className="settings-label"
                                        style={{ marginBottom: 0, fontSize: "1rem" }}
                                    >
                                        Custom !Bangs
                                    </h3>
                                    <div
                                        className={`info-tooltip-container${isTooltipOpen ? " open" : ""}`}
                                        onBlur={(e) => {
                                            if (
                                                !e.currentTarget.contains(
                                                    e.relatedTarget as Node | null
                                                )
                                            ) {
                                                setIsTooltipOpen(false);
                                            }
                                        }}
                                    >
                                        <button
                                            type="button"
                                            className="info-tooltip-trigger"
                                            aria-label="Custom bangs format help"
                                            aria-expanded={isTooltipOpen}
                                            onClick={() => setIsTooltipOpen((prev) => !prev)}
                                        >
                                            <InfoIcon />
                                        </button>
                                        <div className="info-tooltip-text" role="tooltip">
                                            Custom !Bangs let you set your own shortcut for any URL
                                            parameter based search. Use{" "}
                                            <span style="font-family: monospace">%s</span> as a
                                            placeholder for the search query.
                                            <br />
                                            <br />
                                            e.g.: https://www.google.com/search?q=
                                            <span style="font-family: monospace">%s</span>
                                        </div>
                                    </div>
                                </div>
                                <form onSubmit={addCustomBang} className="custom-bang-form">
                                    <div
                                        className="settings-input-wrapper"
                                        style={{ marginBottom: "12px" }}
                                    >
                                        <input
                                            type="text"
                                            placeholder="Tag (e.g. !gh)"
                                            value={cbTag}
                                            onInput={handleCbTagInput}
                                            className="settings-input"
                                            required
                                        />
                                    </div>
                                    <div
                                        className="settings-input-wrapper"
                                        style={{ marginBottom: "12px" }}
                                    >
                                        <input
                                            type="text"
                                            placeholder="Name (Optional)"
                                            value={cbName}
                                            onInput={(e) => setCbName(e.currentTarget.value)}
                                            className="settings-input"
                                        />
                                    </div>
                                    <div
                                        className="settings-input-wrapper"
                                        style={{ marginBottom: "16px" }}
                                    >
                                        <input
                                            type="url"
                                            placeholder="URL (use %s for search query)"
                                            value={cbUrl}
                                            onInput={(e) => {
                                                setCbUrl(e.currentTarget.value);
                                                setCustomBangError("");
                                            }}
                                            className="settings-input"
                                            required
                                        />
                                    </div>
                                    {customBangError && (
                                        <div
                                            className="settings-error"
                                            role="alert"
                                            style={{
                                                display: "block",
                                                color: "var(--error-color, #ff4444)",
                                                marginBottom: "12px"
                                            }}
                                        >
                                            {customBangError}
                                        </div>
                                    )}
                                    <button
                                        type="submit"
                                        style={{
                                            width: "100%",
                                            padding: "10px",
                                            background: "var(--bg-hover, #eee)",
                                            color: "var(--text-title, #131313)",
                                            border: "none",
                                            borderRadius: "8px",
                                            cursor: "pointer",
                                            fontWeight: 500
                                        }}
                                    >
                                        Add !Bang
                                    </button>
                                </form>

                                <div
                                    className="custom-bangs-list"
                                    style={{
                                        marginTop: "16px"
                                    }}
                                >
                                    {customBangs.map((bang) => (
                                        <div
                                            key={bang.t}
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                padding: "12px",
                                                background: "var(--bg-active, #252525)",
                                                marginBottom: "8px",
                                                borderRadius: "8px",
                                                border: "1px solid var(--border-main, #2a2a2a)"
                                            }}
                                        >
                                            <div
                                                style={{
                                                    overflow: "hidden",
                                                    textOverflow: "ellipsis"
                                                }}
                                            >
                                                <strong style={{ color: "var(--text-main, #eee)" }}>
                                                    !{bang.t}
                                                </strong>{" "}
                                                {bang.c && (
                                                    <span
                                                        style={{ opacity: 0.7, marginLeft: "8px" }}
                                                    >
                                                        {bang.c}
                                                    </span>
                                                )}
                                            </div>
                                            <button
                                                onClick={() => removeCustomBang(bang.t)}
                                                style={{
                                                    background: "transparent",
                                                    border: "none",
                                                    color: "var(--text-muted, #666)",
                                                    cursor: "pointer",
                                                    fontSize: "1.2rem",
                                                    padding: "0 8px"
                                                }}
                                                aria-label="Remove"
                                            >
                                                ×
                                            </button>
                                        </div>
                                    ))}
                                    {customBangs.length === 0 && (
                                        <p
                                            style={{
                                                opacity: 0.5,
                                                fontStyle: "italic",
                                                textAlign: "center",
                                                padding: "12px"
                                            }}
                                        >
                                            No custom !Bangs yet.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className={`toast ${showToast ? "visible" : ""}`} style={{ display: "block" }}>
                {toastMessage}
            </div>
        </>
    );
}
