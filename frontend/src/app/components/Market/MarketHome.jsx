"use client";
import React, { useState, useCallback, useRef, useEffect } from "react";
import axios from "axios";
import MarketSearch from "./MarketSearch";
import MarketCategoryTree from "./MarketCategoryTree";
import MarketOrders from "./MarketOrders";
import LpStoreLinks from "./LpStoreLinks";
import Animated from "../Animated";
import { publicApi } from "../../utils/axios";
import { formatNumber, stripEveMarkup } from "../../utils/format";
import { REGIONS, typeIconUrl } from "../../utils/eve";

const ESI     = "https://esi.evetech.net/latest";

// Lore is the least useful thing on the page: three lines, the rest on request.
function ItemDescription({ text }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="market-item-description">
      <p className={open ? "" : "is-clamped"}>{text}</p>
      <button type="button" className="link-button" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        {open ? "Show less" : "Show more"}
      </button>
    </div>
  );
}

// initialItem/initialTypeInfo/initialLpStores come from /market/[typeId], so the item is in the server HTML.
function MarketHome({ initialItem = null, initialTypeInfo = null, initialLpStores }) {
  const [selectedItem,    setSelectedItem]    = useState(initialItem);
  const [typeInfo,        setTypeInfo]        = useState(initialTypeInfo);
  const [regionData,      setRegionData]      = useState({});   // regionId → { buy, sell, loading, error }
  const [expandedRegion,  setExpandedRegion]  = useState(null); // regionId
  const [history,         setHistory]         = useState([]);
  const [historyLoading,  setHistoryLoading]  = useState(false);
  // Guard against stale responses when switching items or hubs quickly
  const activeTypeIdRef = useRef(initialItem?.typeId ?? null);
  const activeRegionRef = useRef(null);
  const [treeOpen,        setTreeOpen]        = useState(false); // phones only; the tree is always shown on wider screens

  // Fetch orders for all 5 regions in parallel — served from backend DB (15-min cache)
  const loadAllRegions = useCallback(async (typeId) => {
    const initial = {};
    REGIONS.forEach((r) => { initial[r.id] = { buy: [], sell: [], loading: true, error: null }; });
    setRegionData(initial);

    // Fetch each region independently so they render as they arrive
    REGIONS.forEach(async (region) => {
      try {
        const res = await publicApi.get(`market/orders`, {
          params: { typeId, regionId: region.id },
        });
        if (activeTypeIdRef.current !== typeId) return; // a newer item was selected meanwhile
        const all = res.data.filter((o) => o.location_id === region.station);
        setRegionData((prev) => ({
          ...prev,
          [region.id]: {
            buy:     all.filter((o) =>  o.is_buy_order).sort((a, b) => b.price - a.price),
            sell:    all.filter((o) => !o.is_buy_order).sort((a, b) => a.price - b.price),
            loading: false,
            error:   null,
          },
        }));
      } catch {
        if (activeTypeIdRef.current !== typeId) return;
        setRegionData((prev) => ({
          ...prev,
          [region.id]: { buy: [], sell: [], loading: false, error: "No data" },
        }));
      }
    });
  }, []);

  // Fetch price history from backend DB (backfills ~13 months on first request, then grows daily)
  const loadHistory = useCallback(async (typeId, regionId) => {
    activeRegionRef.current = regionId;
    const isCurrent = () => activeTypeIdRef.current === typeId && activeRegionRef.current === regionId;
    setHistoryLoading(true);
    setHistory([]);
    try {
      const res = await publicApi.get(`market/history`, {
        params: { typeId, regionId },
      });
      if (isCurrent()) setHistory(res.data);
    } catch {
      if (isCurrent()) setHistory([]);
    } finally {
      if (isCurrent()) setHistoryLoading(false);
    }
  }, []);

  const handleTypeSelect = useCallback(
    (item) => {
      activeTypeIdRef.current = item.typeId;
      activeRegionRef.current = null;
      setSelectedItem(item);
      setTypeInfo(null);
      setExpandedRegion(null);
      setHistory([]);
      setHistoryLoading(false);
      loadAllRegions(item.typeId);
      // Type info (description, volume, mass) comes straight from ESI; the item page already has it server-side
      axios
        .get(`${ESI}/universe/types/${item.typeId}/`, { params: { datasource: "tranquility" } })
        .then((res) => {
          if (activeTypeIdRef.current === item.typeId) setTypeInfo(res.data);
        })
        .catch(() => {});
      // Keep the address shareable/reloadable without a server round trip
      window.history.replaceState(null, "", `/market/${item.typeId}`);
    },
    [loadAllRegions]
  );

  useEffect(() => {
    if (initialItem) loadAllRegions(initialItem.typeId);
  }, [initialItem, loadAllRegions]);

  const handleRegionExpand = useCallback(
    (regionId) => {
      if (expandedRegion === regionId) {
        activeRegionRef.current = null;
        setExpandedRegion(null);
        setHistory([]);
        setHistoryLoading(false);
        return;
      }
      setExpandedRegion(regionId);
      if (selectedItem) loadHistory(selectedItem.typeId, regionId);
    },
    [expandedRegion, selectedItem, loadHistory]
  );

  return (
    <Animated>
      <div id="market-browser">

        {/* ── Left panel ── */}
        <div id="market-left-panel">
          <h2 id="market-panel-header">Browse the market</h2>
          <MarketSearch onItemSelect={handleTypeSelect} />
          <button
            type="button"
            className="market-tree-toggle"
            aria-expanded={treeOpen}
            aria-controls="market-tree"
            onClick={() => setTreeOpen((o) => !o)}
          >
            {treeOpen ? "Hide categories" : "Browse categories"}
          </button>
          <div id="market-tree" className={treeOpen ? "" : "is-collapsed"}>
            <MarketCategoryTree
              onTypeSelect={(...args) => { setTreeOpen(false); handleTypeSelect(...args); }}
              selectedTypeId={selectedItem?.typeId}
            />
          </div>
        </div>

        {/* ── Right panel ── */}
        <div id="market-right-panel">

          {/* Item header */}
          {typeInfo && (
            <div id="market-item-header">
              <img
                src={typeIconUrl(typeInfo.type_id, typeInfo.name, 64)}
                alt=""
                width={56}
                height={56}
                className="market-item-icon"
              />
              <div>
                <h1 className="market-item-name">{typeInfo.name}</h1>
                <div className="market-item-stats">
                  {typeInfo.volume          != null && <span>Volume <b>{formatNumber(typeInfo.volume)} m³</b></span>}
                  {typeInfo.packaged_volume != null && <span>Packaged <b>{formatNumber(typeInfo.packaged_volume)} m³</b></span>}
                  {typeInfo.mass            != null && <span>Mass <b>{formatNumber(typeInfo.mass)} kg</b></span>}
                </div>
                <LpStoreLinks typeId={typeInfo.type_id} name={typeInfo.name}
                              initialStores={typeInfo.type_id === initialItem?.typeId ? initialLpStores : undefined} />
              </div>
            </div>
          )}
          {typeInfo?.description && (
            <ItemDescription key={typeInfo.type_id} text={stripEveMarkup(typeInfo.description)} />
          )}

          {/* Placeholder */}
          {!selectedItem && (
            <div className="empty-state">
              <p className="empty-state-title">Find an item to compare hub prices</p>
              <p>Search by name or open a market group on the left. Orders from all five trade hubs load side by side.</p>
            </div>
          )}

          {/* All-region summary + expanded detail */}
          {selectedItem && (
            <MarketOrders
              regions={REGIONS}
              regionData={regionData}
              expandedRegion={expandedRegion}
              onRegionExpand={handleRegionExpand}
              history={history}
              historyLoading={historyLoading}
            />
          )}
        </div>
      </div>
    </Animated>
  );
}

export default MarketHome;
