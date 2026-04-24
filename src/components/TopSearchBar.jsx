import { useEffect, useMemo, useState } from "react";

export default function TopSearchBar({
  query,
  onQueryChange,
  quickAccess,
  results,
  selectedObject,
  onSelect,
  onGoTo,
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const visibleResults = useMemo(
    () => (query.trim() ? results : quickAccess),
    [query, quickAccess, results],
  );
  const showResults = isFocused && visibleResults.length > 0;
  const panelLabel = query.trim() ? "Results" : "Quick access";

  useEffect(() => {
    setActiveIndex(0);
  }, [query, visibleResults.length]);

  function moveActiveIndex(direction) {
    setActiveIndex((current) => {
      if (!visibleResults.length) {
        return 0;
      }

      return (current + direction + visibleResults.length) % visibleResults.length;
    });
  }

  function submitActiveResult() {
    if (!visibleResults.length) {
      return;
    }

    const result = visibleResults[activeIndex] ?? visibleResults[0];
    onSelect(result);
    onGoTo(result);
  }

  return (
    <div className="top-search">
      <label className="top-search-shell" htmlFor="catalog-search">
        <span className="top-search-icon" aria-hidden="true">
          Space Atlas
        </span>
        <input
          id="catalog-search"
          type="search"
          role="combobox"
          aria-label="Search catalog"
          aria-autocomplete="list"
          aria-expanded={showResults}
          aria-controls="catalog-search-results"
          aria-activedescendant={showResults ? `catalog-search-result-${activeIndex}` : undefined}
          value={query}
          placeholder='Search "Earth", "Mars", "Andromeda", "Sirius"...'
          onChange={(event) => onQueryChange(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => window.setTimeout(() => setIsFocused(false), 120)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              moveActiveIndex(1);
              return;
            }

            if (event.key === "ArrowUp") {
              event.preventDefault();
              moveActiveIndex(-1);
              return;
            }

            if (event.key === "Enter" && visibleResults.length > 0) {
              event.preventDefault();
              submitActiveResult();
              return;
            }

            if (event.key === "Escape") {
              event.preventDefault();
              if (query) {
                onQueryChange("");
              } else {
                setIsFocused(false);
                event.currentTarget.blur();
              }
            }
          }}
        />
        {query ? (
          <button
            type="button"
            className="ghost-button search-clear"
            aria-label="Clear search"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onQueryChange("")}
          >
            Clear
          </button>
        ) : null}
      </label>

      {showResults ? (
        <div id="catalog-search-results" className="search-results" role="listbox" aria-label="Catalog search results">
          <div className="search-results-header">
            <span>{panelLabel}</span>
            <span>{visibleResults.length} items</span>
          </div>
          {visibleResults.map((result, index) => {
            const isSelected = selectedObject.id === result.id;
            const isActive = activeIndex === index;

            return (
              <button
                key={result.id}
                id={`catalog-search-result-${index}`}
                type="button"
                role="option"
                aria-selected={isActive}
                className={`search-result ${isSelected ? "is-selected" : ""} ${isActive ? "is-active" : ""}`}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => {
                  onSelect(result);
                  onGoTo(result);
                }}
              >
                <strong>{result.name}</strong>
                <span>
                  {result.kind.replace("-", " ")} in {result.system}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
