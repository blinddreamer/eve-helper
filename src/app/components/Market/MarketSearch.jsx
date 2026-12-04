"use client";
import React, { useState, useEffect, useRef, useCallback } from "react";
import { publicApi } from "../../utils/axios";
import { typeIconUrl } from "../../utils/eve";


async function buildTypeIndex() {
  const res = await publicApi.get(`market/types`);
  // backend returns [{ typeId, name }, ...]
  return res.data;
}

// loadOnFocus: fetch the ~19k item index only once the box is used (homepage); large: bigger input
function MarketSearch({ onItemSelect, loadOnFocus = false, large = false }) {
  const [types,     setTypes]     = useState([]);   // full index
  const [status,    setStatus]    = useState(loadOnFocus ? "idle" : "loading"); // idle | loading | ready | error
  const [wanted,    setWanted]    = useState(!loadOnFocus);
  const [query,     setQuery]     = useState("");
  const [results,   setResults]   = useState([]);
  const [open,      setOpen]      = useState(false);
  const [active,    setActive]    = useState(-1);    // keyboard-highlighted option
  const inputRef    = useRef(null);
  const wrapperRef  = useRef(null);

  // Load type index from backend (cached globally server-side)
  useEffect(() => {
    if (!wanted) return;
    setStatus("loading");
    buildTypeIndex()
      .then((index) => {
        setTypes(index);
        setStatus("ready");
      })
      .catch(() => setStatus("error"));
  }, [wanted]);

  // Filter as user types
  useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    const q = query.toLowerCase();
    // exact name first, then names starting with the query, then the rest: "plex" finds PLEX before "Full Duplex"
    const rank = (name) => (name === q ? 0 : name.startsWith(q) ? 1 : 2);
    const matches = types
      .filter((t) => t.name.toLowerCase().includes(q))
      .sort((a, b) => rank(a.name.toLowerCase()) - rank(b.name.toLowerCase()) || a.name.localeCompare(b.name))
      .slice(0, 20);
    setResults(matches);
    setActive(-1);
    setOpen(matches.length > 0);
  }, [query, types]);

  // Close on outside click
  useEffect(() => {
    function onClickOutside(e) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleSelect = useCallback(
    (item) => {
      setQuery(item.name);
      setOpen(false);
      onItemSelect(item);
    },
    [onItemSelect]
  );

  function onKeyDown(e) {
    if (!open) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => (i + 1) % results.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => (i <= 0 ? results.length - 1 : i - 1)); }
    else if (e.key === "Enter" && results.length) { e.preventDefault(); handleSelect(results[Math.max(active, 0)]); }
    else if (e.key === "Escape") setOpen(false);
  }

  return (
    <div id="market-search-box" ref={wrapperRef} style={{ position: "relative" }}>
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-label="Search market items"
        aria-expanded={open}
        aria-controls="market-search-results"
        aria-autocomplete="list"
        aria-activedescendant={open && active >= 0 ? `market-search-${results[active]?.typeId}` : undefined}
        onKeyDown={onKeyDown}
        className={`form-control ${large ? "form-control-lg" : "form-control-sm"}`}
        placeholder={
          status === "loading" ? "Loading items…" :
          status === "error"   ? "Search unavailable" :
          large ? "Search any item, e.g. Tritanium or Rorqual" : "Search items"
        }
        disabled={status === "error"} // typing while the index loads is fine: results appear once it's in
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => { setWanted(true); if (results.length > 0) setOpen(true); }}
        autoComplete="off"
      />
      {status === "loading" && (
        <span
          className="spinner-border spinner-border-sm market-search-spinner"
          aria-hidden="true"
        />
      )}
      {open && (
        <ul className="market-search-dropdown" id="market-search-results" role="listbox">
          {results.map((item, i) => (
            <li
              key={item.typeId}
              id={`market-search-${item.typeId}`}
              role="option"
              aria-selected={i === active}
              className={`market-search-option ${i === active ? "active" : ""}`}
              onMouseDown={() => handleSelect(item)}
              onMouseEnter={() => setActive(i)}
            >
              <img
                src={typeIconUrl(item.typeId, item.name)}
                alt=""
                width={18}
                height={18}
                style={{ borderRadius: 2, marginRight: 6, flexShrink: 0 }}
                onError={(e) => { e.target.style.display = "none"; }}
              />
              {item.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default MarketSearch;
