"use client";
import { useMemo } from "react";
import Table from "react-bootstrap/Table";

function PiResult(props) {
  const {
    piList,
    selectedItem,
    basicFactory,
    advancedFactory,
    specialFactory,
    volume,
  } = props;

  // Calculate the production chain
  const productionChain = useMemo(() => {
    if (!selectedItem || !piList.length) return [];

    const selectedPi = piList.find((pi) => pi.name === selectedItem);
    if (!selectedPi) return [];

    const results = [];

    // Recursive function to calculate requirements
    const calculateRequirements = (itemId, requiredQuantity, depth = 0) => {
      const item = piList.find((pi) => pi.id === itemId);
      if (!item || item.type === 0) return; // Skip planets (T0)

      // Determine factory count based on tier
      // T1 = raw materials (no factory needed, bought from market)
      // T2 = Basic factories
      // T3 = Advanced factories
      // T4/T5 = Special factories
      let factoryCount = 1;
      if (item.type === 2) factoryCount = basicFactory || 1;
      else if (item.type === 3) factoryCount = advancedFactory || 1;
      else if (item.type === 4) factoryCount = specialFactory || 1;

      // Calculate production cycles needed
      const outputPerCycle = item.quantity || 1;
      const cyclesNeeded = Math.ceil(requiredQuantity / outputPerCycle);

      // Calculate time (cycles run in parallel across factories)
      // Each factory handles its portion of cycles
      const cyclesPerFactory = Math.ceil(cyclesNeeded / factoryCount);
      const totalTime = item.cycleTime ? cyclesPerFactory * item.cycleTime : 0;

      // Calculate actual output (might be more than required due to rounding)
      const actualOutput = cyclesNeeded * outputPerCycle;

      // Calculate total price for all items
      const totalPrice = (item.price || 0) * requiredQuantity;

      results.push({
        id: item.id,
        name: item.name,
        tier: item.type,
        icon: item.icon,
        requiredQuantity,
        actualOutput,
        cycleTime: item.cycleTime || 0,
        cyclesNeeded,
        factoryCount,
        cyclesPerFactory,
        totalTime,
        depth,
        price: item.price || 0,
        totalPrice,
      });

      // Process dependencies
      if (item.dependencies && item.dependencies.length > 0) {
        item.dependencies.forEach((dep) => {
          if (dep.isInput && dep.quantity) {
            // Calculate how much of this dependency we need
            const depQuantityNeeded = dep.quantity * cyclesNeeded;
            calculateRequirements(dep.typeID, depQuantityNeeded, depth + 1);
          }
        });
      }
    };

    calculateRequirements(selectedPi.id, volume);

    // Sort by tier (type) in descending order (P4 -> P0)
    return results.sort((a, b) => b.tier - a.tier);
  }, [
    selectedItem,
    piList,
    volume,
    basicFactory,
    advancedFactory,
    specialFactory,
  ]);

  // Format time from seconds to readable format
  const formatTime = (seconds) => {
    if (!seconds) return "N/A";
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) return `${hours}h ${minutes}m ${secs}s`;
    if (minutes > 0) return `${minutes}m ${secs}s`;
    return `${secs}s`;
  };

  const getTierName = (type) => {
    // type 1 = raw resource (P0) ... type 5 = P4
    return type >= 1 && type <= 5 ? `P${type - 1}` : "Unknown";
  };

  const getFactoryType = (tier) => {
    if (tier === 1) return "N/A"; // P0 is raw materials, no factory
    if (tier === 2) return "Basic";
    if (tier === 3) return "Advanced";
    if (tier === 4) return "Special";
    return "N/A";
  };

  // Calculate total T1 cost (must be before early returns)
  const totalT1Cost = useMemo(() => {
    return productionChain
      .filter((item) => item.tier === 1)
      .reduce((sum, item) => sum + item.totalPrice, 0);
  }, [productionChain]);

  // Calculate total build time by summing up each tier's total time
  const totalBuildTime = useMemo(() => {
    if (productionChain.length === 0) return 0;

    // Group by tier and sum times within each tier
    const tierTimes = {};
    productionChain.forEach((item) => {
      if (!tierTimes[item.tier]) {
        tierTimes[item.tier] = 0;
      }
      tierTimes[item.tier] += item.totalTime;
    });

    // Sum all tier times
    return Object.values(tierTimes).reduce((sum, time) => sum + time, 0);
  }, [productionChain]);

  if (!selectedItem) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">Pick an end product to plan its chain</p>
        <p>Choose a P1 to P4 commodity on the left, or click one in the diagram below.</p>
      </div>
    );
  }

  if (productionChain.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">No production data for {selectedItem}</p>
      </div>
    );
  }

  const formatISK = (amount) => {
    return (
      new Intl.NumberFormat("en-US", {
        style: "decimal",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount) + " ISK"
    );
  };

  return (
    <div className="pi-result">
      <h2 className="pi-result-title">Production chain for {selectedItem}</h2>
      {totalT1Cost > 0 && (
        <dl className="pi-summary">
          <div>
            <dt>P0 material cost</dt>
            <dd>{formatISK(totalT1Cost)}</dd>
          </div>
          <div>
            <dt>Total build time</dt>
            <dd>{formatTime(totalBuildTime)}</dd>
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
        <tbody>
          {(() => {
            const rows = [];
            let currentTier = null;

            productionChain.forEach((item, index) => {
              // Add separator row BEFORE starting a new tier (showing what's needed to build this tier)
              if (currentTier !== item.tier) {
                // Calculate totals for the NEW tier we're about to show
                const tierItemsPrice = productionChain.filter(
                  (i) => i.tier === item.tier - 1
                );
                const tierItemsTime = productionChain.filter(
                  (i) => i.tier === item.tier
                );
                const tierTotalPrice = tierItemsPrice.reduce(
                  (sum, i) => sum + i.totalPrice,
                  0
                );
                // Total build time = sum of all individual times (sequential production with given factories)
                let factoryCount = 1;
                if (item.tier === 2) factoryCount = basicFactory || 1;
                else if (item.tier === 3) factoryCount = advancedFactory || 1;
                else if (item.tier === 4) factoryCount = specialFactory || 1;
                const availableCyclePerJob = Math.ceil(
                  tierItemsTime.reduce((sum, i) => sum + i.cyclesNeeded, 0) /
                    factoryCount
                );
                const tierTotalTime = availableCyclePerJob * item.cycleTime;

                rows.push(
                  <tr key={`separator-${item.tier}`} className="pi-tier-row">
                    <td colSpan="11">
                      <span className="pi-tier-name">{getTierName(item.tier)}</span>
                      {item.tier === 1 ? (
                        <span>Raw materials, extracted on planets</span>
                      ) : (
                        <>
                          <span>
                            {getTierName(item.tier - 1)} material cost{" "}
                            {tierTotalPrice > 0 ? formatISK(tierTotalPrice) : "—"}
                          </span>
                          <span>Build time {formatTime(tierTotalTime)}</span>
                        </>
                      )}
                    </td>
                  </tr>
                );

                currentTier = item.tier;
              }

              // Add the item row
              rows.push(
                <tr key={`${item.id}-${index}`}>
                  <td>
                    <div className="pi-item" style={{ paddingLeft: `${item.depth * 16}px` }}>
                      <img src={item.icon} alt="" width={24} height={24} />
                      <span>{item.name}</span>
                    </div>
                  </td>
                  <td>{getTierName(item.tier)}</td>
                  <td>{getFactoryType(item.tier)}</td>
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

            return rows;
          })()}
        </tbody>
      </Table>
      </div>
    </div>
  );
}

export default PiResult;
