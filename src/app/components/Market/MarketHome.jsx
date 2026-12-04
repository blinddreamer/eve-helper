"use client";
import React, { useState, useCallback, useRef, useEffect } from "react";
import axios from "axios";
import { Alert } from "react-bootstrap";
import MarketSearch from "./MarketSearch";
import MarketCategoryTree from "./MarketCategoryTree";
import MarketOrders from "./MarketOrders";
import MarketHistory from "./MarketHistory";
import Animated from "../Animated";
import { publicApi } from "../../utils/axios";
import { formatNumber, stripEveMarkup } from "../../utils/format";

const ESI     = "https://esi.evetech.net/latest";

function typeIconEndpoint(name) {
  if (name && name.endsWith(" Blueprint Copy")) return "bpc";
  if (name && name.endsWith(" Blueprint")) return "bp";
  return "icon";
}

export const REGIONS = [
  { id: 10000002, name: "Jita",    full: "The Forge"     },
  { id: 10000043, name: "Amarr",   full: "Domain"        },
  { id: 10000030, name: "Rens",    full: "Heimatar"      },
  { id: 10000032, name: "Dodixie", full: "Sinq Laison"   },
  { id: 10000042, name: "Hek",     full: "Metropolis"    },
];

// initialItem/initialTypeInfo come from /market/[typeId], so the item is in the server HTML.
function MarketHome({ initialItem = null, initialTypeInfo = null }) {
  const [selectedItem,    setSelectedItem]    = useState(initialItem);
  const [typeInfo,        setTypeInfo]        = useState(initialTypeInfo);
  const [regionData,      setRegionData]      = useState({});   // regionId → { buy, sell, loading, error }
  const [expandedRegion,  setExpandedRegion]  = useState(null); // regionId
  const [history,         setHistory]         = useState([]);
  const [historyLoading,  setHistoryLoading]  = useState(false);
  const activeTypeIdRef = useRef(initialItem?.typeId ?? null); // guards against stale responses when switching items quickly

  // Fetch orders for all 5 regions in parallel — served from backend DB (15-min cache)
  const loadAllRegions = useCallback(async (typeId) => {
    const initial = {};
    REGIONS.forEach((r) => { initial[r.id] = { buy: [], sell: [], loading: true, error: null }; });
    setRegionData(initial);

    // Fetch EVE type info (description, volume, mass) directly from ESI — no DB for this
    axios
      .get(`${ESI}/universe/types/${typeId}/`, { params: { datasource: "tranquility" } })
      .then((res) => {
        if (activeTypeIdRef.current === typeId) setTypeInfo(res.data);
      })
      .catch(() => {});

    // Fetch each region independently so they render as they arrive
    REGIONS.forEach(async (region) => {
      try {
        const res = await publicApi.get(`market/orders`, {
          params: { typeId, regionId: region.id },
        });
        if (activeTypeIdRef.current !== typeId) return; // a newer item was selected meanwhile
        const all = res.data;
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
    setHistoryLoading(true);
    setHistory([]);
    try {
      const res = await publicApi.get(`market/history`, {
        params: { typeId, regionId },
      });
      if (activeTypeIdRef.current !== typeId) return;
      setHistory(res.data);
    } catch {
      if (activeTypeIdRef.current !== typeId) return;
      setHistory([]);
    } finally {
      if (activeTypeIdRef.current === typeId) setHistoryLoading(false);
    }
  }, []);

  const handleTypeSelect = useCallback(
    (item) => {
      activeTypeIdRef.current = item.typeId;
      setSelectedItem(item);
      setTypeInfo(null);
      setExpandedRegion(null);
      setHistory([]);
      loadAllRegions(item.typeId);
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
        setExpandedRegion(null);
        setHistory([]);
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
          <div id="market-panel-header">Browse</div>
          <MarketSearch onItemSelect={handleTypeSelect} />
          <MarketCategoryTree
            onTypeSelect={handleTypeSelect}
            selectedTypeId={selectedItem?.typeId}
          />
        </div>

        {/* ── Right panel ── */}
        <div id="market-right-panel">

          {/* Item header */}
          {typeInfo && (
            <div id="market-item-header">
              <img
                src={`https://images.evetech.net/types/${typeInfo.type_id}/${typeIconEndpoint(typeInfo.name)}?size=64`}
                alt={typeInfo.name}
                width={52}
                height={52}
                style={{ borderRadius: 3, border: "1px solid var(--market-border)", flexShrink: 0 }}
              />
              <div>
                <h1 style={{ fontSize: "1rem", fontWeight: 600, margin: 0 }}>{typeInfo.name}</h1>
                <div className="text-muted" style={{ fontSize: "0.75rem" }}>
                  {typeInfo.volume         != null && <>Vol: {formatNumber(typeInfo.volume)} m³</>}
                  {typeInfo.packaged_volume != null && <> · Packaged: {formatNumber(typeInfo.packaged_volume)} m³</>}
                  {typeInfo.mass           != null && <> · Mass: {formatNumber(typeInfo.mass)} kg</>}
                </div>
                {typeInfo.description && (
                  <p className="text-muted market-item-description">{stripEveMarkup(typeInfo.description)}</p>
                )}
              </div>
            </div>
          )}

          {/* Placeholder */}
          {!selectedItem && (
            <Alert variant="success" style={{ marginTop: 20, fontSize: "1rem" }}>
              Select an item from the category tree or search to view market data.
            </Alert>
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
