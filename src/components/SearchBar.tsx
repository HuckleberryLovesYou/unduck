import { useState, useEffect, useRef, useMemo } from "preact/hooks";
import { CustomBang } from "./Settings";
import { handleRedirect } from "../lib/utils";
import { SearchIcon } from "./SearchIcon";
import { extensionBangs } from "../extensionBang";
import {
    getPreparedStaticBangs,
    prepareCustomBangs,
    prepareExtensionBangs,
    searchBangs,
    PreparedBang
} from "../lib/searchUtils";

interface SearchBarProps {
    openInNewTab: boolean;
    defaultBang: string;
    customBangs: CustomBang[];
    setNeedsExtension: (val: boolean) => void;
    setPendingRedirect: (url: string | null) => void;
}

export function SearchBar(props: SearchBarProps) {
    const [query, setQuery] = useState("");
    const [cursorPos, setCursorPos] = useState(0);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [bangMatches, setBangMatches] = useState<PreparedBang[]>([]);
    const [selectedIndex, setSelectedIndex] = useState(-1);
    const inputRef = useRef<HTMLInputElement>(null);

    const preparedStaticBangs = getPreparedStaticBangs();

    const allPreparedBangs = useMemo(() => {
        return [
            ...prepareExtensionBangs(extensionBangs),
            ...prepareCustomBangs(props.customBangs),
            ...preparedStaticBangs
        ];
    }, [props.customBangs, preparedStaticBangs]);

    const getSearchTerms = (): string[] => {
        try {
            const stored = localStorage.getItem("searchTerms");
            return stored ? JSON.parse(stored) : [];
        } catch {
            return [];
        }
    };

    const saveSearchTerm = (term: string) => {
        const trimmedTerm = term.trim();
        if (!trimmedTerm) return;

        const terms = getSearchTerms();
        const index = terms.indexOf(trimmedTerm);
        if (index !== -1) terms.splice(index, 1);
        terms.unshift(trimmedTerm);
        if (terms.length > 20) terms.splice(20);
        localStorage.setItem("searchTerms", JSON.stringify(terms));
    };

    const doSearch = (termOverride?: string) => {
        const term = termOverride !== undefined ? termOverride : query;
        if (!term.trim()) return;
        saveSearchTerm(term);

        handleRedirect(
            term,
            props.defaultBang,
            props.customBangs,
            props.setNeedsExtension,
            props.setPendingRedirect,
            props.openInNewTab
        );
    };

    useEffect(() => {
        const textBeforeCursor = query.slice(0, cursorPos).toLowerCase();
        setSelectedIndex(-1);

        const bangMatch = textBeforeCursor.match(/(?:^|\s)!(\S*)$/);

        if (bangMatch) {
            const bangPrefix = bangMatch[1];
            const timer = setTimeout(() => {
                const matches = searchBangs(allPreparedBangs, bangPrefix, 5);
                setBangMatches(matches);
                setSuggestions([]);
            }, 100);
            return () => clearTimeout(timer);
        } else {
            setBangMatches([]);

            const cleanQ = query.toLowerCase().replace(/!\S+/g, "").trim();
            const history = getSearchTerms();

            if (!cleanQ) {
                setSuggestions(history.slice(0, 5));
            } else {
                const matches = history.filter((h) => h.toLowerCase().includes(cleanQ)).slice(0, 5);
                setSuggestions(matches);
            }
        }
    }, [query, cursorPos, allPreparedBangs]);

    const handleSelection = (item: string | PreparedBang) => {
        if (typeof item !== "string") {
            const before = query.slice(0, cursorPos);
            const after = query.slice(cursorPos);
            const updatedBefore = before.replace(/!(\S*)$/, `!${item.tag} `);
            const nextQuery = updatedBefore + after;
            const nextCursor = updatedBefore.length;
            setQuery(nextQuery);
            requestAnimationFrame(() => {
                inputRef.current?.focus();
                inputRef.current?.setSelectionRange(nextCursor, nextCursor);
                setCursorPos(nextCursor);
            });
            setBangMatches([]);
            setSuggestions([]);
            return;
        } else {
            // If the item itself contains a bang, just use it as is
            if (item.includes("!")) {
                setQuery(item);
            } else {
                const existingBangs = query.match(/!\S+/g);
                if (existingBangs) {
                    const bangsFound = query.match(/!\S+/g) || [];
                    const startsWithBang = query.trim().startsWith("!");

                    if (startsWithBang) {
                        setQuery(`${bangsFound.join(" ")} ${item}`);
                    } else {
                        setQuery(`${item} ${bangsFound.join(" ")}`);
                    }
                } else {
                    setQuery(item);
                }
            }
        }
        inputRef.current?.focus();
        setBangMatches([]);
        setSuggestions([]);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
        const totalItems = [...bangMatches, ...suggestions];

        if (totalItems.length > 0) {
            if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelectedIndex((prev) => (prev + 1) % totalItems.length);
            } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelectedIndex((prev) => (prev - 1 + totalItems.length) % totalItems.length);
            } else if (e.key === "Enter" && selectedIndex >= 0) {
                e.preventDefault();
                handleSelection(totalItems[selectedIndex]);
                return;
            }
        }

        if (e.key === "Enter") {
            doSearch();
        } else if (e.key === "Escape") {
            setBangMatches([]);
            setSuggestions([]);
            setSelectedIndex(-1);
        }
    };

    return (
        <div className="search-page">
            <div className="search-page-content">
                <h1 className="search-page-title">Unduck</h1>
                <div className="search-box-wrapper">
                    <div className="search-box-container">
                        <button
                            type="button"
                            className="icon-button search-icon"
                            aria-label="Search"
                            onClick={() => doSearch()}
                        >
                            <SearchIcon className="icon" />
                        </button>
                        <input
                            ref={inputRef}
                            type="text"
                            id="searchbar-input"
                            aria-label="Search query"
                            value={query}
                            onInput={(e) => {
                                setQuery(e.currentTarget.value);
                                setCursorPos(
                                    e.currentTarget.selectionStart ?? e.currentTarget.value.length
                                );
                            }}
                            onClick={(e) =>
                                setCursorPos(
                                    e.currentTarget.selectionStart ?? e.currentTarget.value.length
                                )
                            }
                            onKeyUp={(e) => {
                                if (
                                    e.key !== "ArrowDown" &&
                                    e.key !== "ArrowUp" &&
                                    e.key !== "Enter"
                                ) {
                                    setCursorPos(
                                        e.currentTarget.selectionStart ??
                                            e.currentTarget.value.length
                                    );
                                }
                            }}
                            onKeyDown={handleKeyDown}
                            placeholder="Search…"
                            autoComplete="off"
                            autoFocus
                        />

                        {(suggestions.length > 0 || bangMatches.length > 0) && (
                            <div className="history-dropdown" style={{ display: "block" }}>
                                {bangMatches.length > 0 &&
                                    bangMatches.map((b, idx) => (
                                        <button
                                            key={`${b.type}-${b.tag}`}
                                            className={`history-button ${
                                                selectedIndex === idx ? "selected" : ""
                                            }`}
                                            onClick={() => handleSelection(b)}
                                            onMouseEnter={() => setSelectedIndex(idx)}
                                        >
                                            <strong>!{b.tag}</strong>{" "}
                                            <span style={{ opacity: 0.7 }}> - {b.name}</span>
                                        </button>
                                    ))}
                                {suggestions.map((s, idx) => (
                                    <button
                                        key={s}
                                        className={`history-button ${
                                            selectedIndex === bangMatches.length + idx
                                                ? "selected"
                                                : ""
                                        }`}
                                        onClick={() => handleSelection(s)}
                                        onMouseEnter={() =>
                                            setSelectedIndex(bangMatches.length + idx)
                                        }
                                    >
                                        {s}
                                    </button>
                                ))}
                            </div>
                        )}

                        {query && (
                            <button
                                type="button"
                                className="icon-button clear-icon"
                                aria-label="Clear search"
                                onClick={() => {
                                    setQuery("");
                                    inputRef.current?.focus();
                                }}
                            >
                                <img src="/clear-icon.svg" alt="Clear" className="icon" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
