"use client";
import { useMemo } from "react";
import Table from "react-bootstrap/Table";
import { buildChain, tierTime, totalBuildTime } from "../../utils/pi.mjs";

const isk = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const formatISK = (amount) => isk.format(amount) + " ISK";

function formatTime(seconds) {
  if (!seconds) return "N/A";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}

// type 1 = raw resource (P0) ... type 5 = P4
const tierName = (type) => (type >= 1 && type <= 5 ? `P${type - 1}` : "Unknown");
const FACTORY_TYPE = { 2: "Basic", 3: "Advanced", 4: "Special" };

function PiResult({ piList, selectedItem, basicFactory, advancedFactory, specialFactory, volume }) {
  const factories = useMemo(
    () => ({ 2: basicFactory, 3: advancedFactory, 4: specialFactory }),
    [basicFactory, advancedFactory, specialFactory]
  );
  const chain = useMemo(
    () => (selectedItem ? buildChain(piList, selectedItem, volume, factories) : []),
    [piList, selectedItem, volume, factories]
  );
  const rawCost = chain.filter((i) => i.tier === 1).reduce((sum, i) => sum + i.totalPrice, 0);

  if (!selectedItem) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">Pick an end product to plan its chain</p>
        <p>Choose a P1 to P4 commodity as the end product, or pick one in the diagram below.</p>
      </div>
    );
  }

  if (chain.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">No production data for {selectedItem}</p>
      </div>
    );
  }

  // a heading row before each tier: what the tier below costs and how long this tier takes
  const rows = [];
  chain.forEach((item, index) => {
    if (index === 0 || chain[index - 1].tier !== item.tier) {
      const inputCost = chain.filter((i) => i.tier === item.tier - 1).reduce((sum, i) => sum + i.totalPrice, 0);
      rows.push(
        <tr key={`separator-${item.tier}`} className="pi-tier-row">
          <td colSpan="11">
            <span className="pi-tier-name">{tierName(item.tier)}</span>
            {item.tier === 1 ? (
              <span>Raw materials, extracted on planets</span>
            ) : (
              <>
                <span>
                  {tierName(item.tier - 1)} material cost {inputCost > 0 ? formatISK(inputCost) : "—"}
                </span>
                <span>Build time {formatTime(tierTime(chain, item.tier, factories))}</span>
              </>
            )}
          </td>
        </tr>
      );
    }
    rows.push(
      <tr key={`${item.id}-${index}`}>
        <td>
          <div className="pi-item" style={{ paddingLeft: `${item.depth * 16}px` }}>
            <img src={item.icon} alt="" width={24} height={24} />
            <span>{item.name}</span>
          </div>
        </td>
        <td>{tierName(item.tier)}</td>
        <td>{FACTORY_TYPE[item.tier] || "N/A"}</td>
        <td className="num">{item.requiredQuantity.toLocaleString()}</td>
        <td className="num">{item.actualOutput.toLocaleString()}</td>
        <td className="num">{item.cyclesNeeded}</td>
        <td className="num">{item.factoryCount}</td>
        <td className="num">{item.cyclesPerFactory}</td>
        <td className="num">{formatTime(item.cycleTime)}</td>
        <td className="num">{formatTime(item.totalTime)}</td>
        <td className="num">{item.totalPrice > 0 ? formatISK(item.totalPrice) : "—"}</td>
      </tr>
    );
  });

  return (
    <div className="pi-result">
      <h2 className="pi-result-title">Production chain for {selectedItem}</h2>
      {rawCost > 0 && (
        <dl className="pi-summary">
          <div>
            <dt>P0 material cost</dt>
            <dd>{formatISK(rawCost)}</dd>
          </div>
          <div>
            <dt>Total build time</dt>
            <dd>{formatTime(totalBuildTime(chain, factories))}</dd>
          </div>
        </dl>
      )}

      <div className="table-scroll">
        <Table hover size="sm" className="pi-table">
          <thead>
            <tr>
              <th>Material</th>
              <th>Tier</th>
              <th>Factory Type</th>
              <th className="num">Required</th>
              <th className="num">Output</th>
              <th className="num">Cycles</th>
              <th className="num">Factories</th>
              <th className="num">Cycles / factory</th>
              <th className="num">Cycle time</th>
              <th className="num">Total time</th>
              <th className="num">Total price</th>
            </tr>
          </thead>
          <tbody>{rows}</tbody>
        </Table>
      </div>
    </div>
  );
}

export default PiResult;
