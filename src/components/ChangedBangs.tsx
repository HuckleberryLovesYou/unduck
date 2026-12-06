import { useRef, useState } from "preact/hooks";
import { changedBangs } from "../lib/changedBangs";
import { CopyIcon } from "./CopyIcon";
import { ExternalLinkIcon } from "./ExternalLinkIcon";

export function ChangedBangs() {
    const [copiedChip, setCopiedChip] = useState<{
        cardIndex: number;
        tag: string;
    } | null>(null);
    const copyTimeoutRef = useRef<number | null>(null);

    const handleCopy = async (text: string, cardIndex: number) => {
        if (!text || text === "-" || text === "None") return;
        try {
            await navigator.clipboard.writeText(text);
            if (copyTimeoutRef.current) {
                clearTimeout(copyTimeoutRef.current);
            }
            setCopiedChip({ cardIndex, tag: text });
            copyTimeoutRef.current = window.setTimeout(() => setCopiedChip(null), 2000);
        } catch (err) {
            console.error("Failed to copy text: ", err);
        }
    };

    return (
        <div className="changed-bangs-page">
            <div className="changed-bangs-header">
                <h1 className="changed-bangs-title">Changed Bangs</h1>
                <p className="changed-bangs-description">
                    This fork includes several custom bang overrides for better utility.
                </p>
            </div>

            <div className="changed-bangs-grid">
                {changedBangs.map((bang, index) => {
                    const changedTags =
                        bang.changed && bang.changed !== "None"
                            ? bang.changed
                                  .split(",")
                                  .map((tag) => tag.trim())
                                  .filter(Boolean)
                            : [];

                    return (
                        <div className="changed-bang-card" key={index}>
                            <div className="bang-card-left">
                                <div className="bang-compare">
                                    {bang.original && bang.original !== "None" ? (
                                        <span
                                            className="bang-original"
                                            title={`Original: ${bang.original}`}
                                        >
                                            {bang.original}
                                        </span>
                                    ) : (
                                        <span className="bang-none" title="No original bang">
                                            None
                                        </span>
                                    )}
                                    <span className="bang-arrow">→</span>
                                    {changedTags.length > 0 ? (
                                        <div className="bang-changed-chips">
                                            {changedTags.map((tag) => (
                                                <button
                                                    key={tag}
                                                    type="button"
                                                    className="bang-changed copyable"
                                                    onClick={() => handleCopy(tag, index)}
                                                    title={`Copy ${tag}`}
                                                    aria-label={`Copy ${tag}`}
                                                >
                                                    <span>{tag}</span>
                                                    <CopyIcon
                                                        className="bang-copy-icon"
                                                        isCopied={
                                                            copiedChip?.cardIndex === index &&
                                                            copiedChip?.tag === tag
                                                        }
                                                    />
                                                </button>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="bang-none" title="No replacement bang">
                                            None
                                        </span>
                                    )}
                                </div>
                                <div className="bang-description-wrapper">
                                    <p className="bang-description">{bang.description}</p>
                                    {bang.isExtensionRequired && (
                                        <span className="bang-extension-badge">
                                            Extension required
                                        </span>
                                    )}
                                </div>
                            </div>

                            {bang.url && (
                                <a
                                    href={bang.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="bang-card-link"
                                    title="Visit link"
                                    aria-label={`Visit ${bang.url}`}
                                >
                                    <ExternalLinkIcon className="bang-external-icon" />
                                </a>
                            )}

                            {copiedChip?.cardIndex === index && (
                                <div className="bang-copied-message">Copied {copiedChip.tag}!</div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
