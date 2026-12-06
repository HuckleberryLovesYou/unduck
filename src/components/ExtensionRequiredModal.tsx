import { FunctionalComponent } from "preact";
import { useEffect } from "preact/hooks";
import { getBrowserType } from "../lib/utils";

interface ExtensionRequiredModalProps {
    onSkip: () => void;
    onRetry: () => void;
    onClose: () => void;
    dontShowAgain: boolean;
    setDontShowAgain: (value: boolean) => void;
}

export const ExtensionRequiredModal: FunctionalComponent<ExtensionRequiredModalProps> = ({
    onSkip,
    onRetry,
    onClose,
    dontShowAgain,
    setDontShowAgain
}) => {
    const browserType = getBrowserType();
    const extensionLink =
        browserType === "firefox"
            ? "https://addons.mozilla.org/en-US/firefox/addon/unduck-helper/"
            : "https://github.com/HuckleberryLovesYou/unduck-extension/releases/latest";

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [onClose]);

    return (
        <div className="settings-overlay" onClick={onClose} style={{ display: "block" }}>
            <div
                className="settings-popup"
                role="dialog"
                aria-modal="true"
                aria-labelledby="extension-modal-title"
                onClick={(e) => e.stopPropagation()}
                style={{ display: "block" }}
            >
                <div className="settings-popup-header">
                    <h2 id="extension-modal-title">Extension Required</h2>
                    <button
                        type="button"
                        className="settings-close"
                        onClick={onClose}
                        aria-label="Close modal"
                    >
                        ×
                    </button>
                </div>

                <div className="settings-popup-content extension-modal-content">
                    <p className="extension-modal-text">
                        This site doesn't support searching via URL directly. To autofill your
                        query, you need the <strong>Unduck Helper</strong> extension.
                    </p>

                    <div className="extension-modal-actions">
                        {browserType === "unsupported" ? (
                            <p className="extension-modal-text">
                                Your current browser does not support the{" "}
                                <strong>Unduck Helper</strong> extension. You can continue without
                                autofill below.
                            </p>
                        ) : (
                            <>
                                <a
                                    href={extensionLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="extension-install-btn"
                                >
                                    {browserType === "firefox"
                                        ? "Get Add-on for Firefox"
                                        : "Get Extension on GitHub Releases"}
                                </a>

                                <button
                                    type="button"
                                    onClick={onRetry}
                                    className="extension-skip-btn"
                                >
                                    I installed it — Retry / Reload
                                </button>
                            </>
                        )}

                        <button type="button" onClick={onSkip} className="extension-skip-btn">
                            Skip (Open without Query)
                        </button>
                    </div>

                    <div className="extension-modal-footer">
                        <input
                            type="checkbox"
                            id="dontShow"
                            checked={dontShowAgain}
                            onChange={(e) => setDontShowAgain(e.currentTarget.checked)}
                            className="extension-checkbox"
                        />
                        <label htmlFor="dontShow" className="extension-checkbox-label">
                            Don't show again
                        </label>
                    </div>
                </div>
            </div>
        </div>
    );
};
