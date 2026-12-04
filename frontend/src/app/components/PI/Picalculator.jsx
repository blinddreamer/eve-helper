"use client";
import { useState, useEffect } from "react";
import PiForm from "./PiForm";
import PiResult from "./PiResult";
import { publicApi } from "../../utils/axios";

export default function Picalculator() {
  const [piList, setPiList] = useState([]);
  const [hoveredResource, setHoveredResource] = useState(null);
  const [hoveredDependencies, setHoveredDependencies] = useState(new Set());
  const [hoveredDependents, setHoveredDependents] = useState(new Set());
  const [selectedItem, setSelectedItem] = useState(null);
  const [volume, setVolume] = useState(1);
  const [basicFactory, setBasicFactory] = useState(1);
  const [advancedFactory, setAdvancedFactory] = useState(1);
  const [specialFactory, setSpecialFactory] = useState(1);

  // Update chain highlighting when selectedItem changes
  useEffect(() => {
    if (selectedItem && piList.length > 0) {
      const selected = piList.find((pi) => pi.name === selectedItem);
      if (selected) {
        const dependencies = new Set();
        const dependents = new Set();
        findAllDependencies(selected.id, dependencies);
        findAllDependents(selected.id, dependents);
        setHoveredDependencies(dependencies);
        setHoveredDependents(dependents);
      }
    } else {
      setHoveredDependencies(new Set());
      setHoveredDependents(new Set());
    }
  }, [selectedItem, piList]);

  // EVE names planetary tiers P0 (raw) to P4
  const categories = ["P0", "P1", "P2", "P3", "P4"];

  useEffect(() => {
    const fetchPiData = async () => {
      try {
        const response = await publicApi.get("pi");
        if (response.status === 200) {
          setPiList(response.data);
        } else {
          throw new Error(`Server Error: ${response.statusText}`);
        }
      } catch (error) {
        console.error("Error:", error.message);
      }
    };

    fetchPiData();
  }, []);

  const findAllDependencies = (itemId, visited = new Set()) => {
    if (visited.has(itemId)) return;
    visited.add(itemId);

    const item = piList.find((pi) => pi.id === itemId);
    if (item && item.dependencies) {
      item.dependencies.forEach((dep) =>
        findAllDependencies(dep.typeID, visited)
      );
    }
  };

  const findAllDependents = (itemId, visited = new Set()) => {
    if (visited.has(itemId)) return;
    visited.add(itemId);

    piList.forEach((pi) => {
      if (
        pi.dependencies &&
        pi.dependencies.some((dep) => dep.typeID === itemId)
      ) {
        findAllDependents(pi.id, visited);
      }
    });
  };

  const handleHover = (hovered) => {
    // Only allow hover effects if nothing is selected
    if (selectedItem) return;

    setHoveredResource(hovered);
    if (hovered) {
      const dependencies = new Set();
      const dependents = new Set();
      findAllDependencies(hovered, dependencies);
      findAllDependents(hovered, dependents);
      setHoveredDependencies(dependencies);
      setHoveredDependents(dependents);
    } else {
      setHoveredDependencies(new Set());
      setHoveredDependents(new Set());
    }
  };

  const handleSelection = (pi) => {
    if (pi.type <= 1) return; // raw resources (P0) have nothing to build

    if (selectedItem === pi.name) {
      // Deselect
      setSelectedItem(null);
      setHoveredDependencies(new Set());
      setHoveredDependents(new Set());
    } else {
      // Select and highlight chain
      setSelectedItem(pi.name);
      const dependencies = new Set();
      const dependents = new Set();
      findAllDependencies(pi.id, dependencies);
      findAllDependents(pi.id, dependents);
      setHoveredDependencies(dependencies);
      setHoveredDependents(dependents);
    }
  };

  const chipClass = (pi, extra = "") => {
    const inChain = hoveredDependencies.has(pi.id) || hoveredDependents.has(pi.id);
    const selected = selectedItem === pi.name;
    const hovered = hoveredResource === pi.id;
    // a chain is showing (selected or hovered): fade everything outside it so it stands out
    const tracing = selectedItem || hoveredResource;
    return [
      "pi-chip",
      extra,
      selected && "is-selected",
      (inChain || hovered) && !selected && "in-chain",
      hovered && !selected && "is-hovered",
      tracing && !selected && !inChain && !hovered && "is-dim",
    ].filter(Boolean).join(" ");
  };

  return (
    <div className="pi-page">
      <div className="tool-layout">
        <aside className="tool-panel">
          <PiForm
            piList={piList}
            setAdvancedFactory={setAdvancedFactory}
            setVolume={setVolume}
            setBasicFactory={setBasicFactory}
            setSpecialFactory={setSpecialFactory}
            selectedItem={selectedItem}
            setSelectedItem={setSelectedItem}
            volume={volume}
            basicFactory={basicFactory}
            advancedFactory={advancedFactory}
            specialFactory={specialFactory}
          />
        </aside>
        <div className="tool-output">
          <PiResult
            piList={piList}
            selectedItem={selectedItem}
            basicFactory={basicFactory}
            advancedFactory={advancedFactory}
            specialFactory={specialFactory}
            volume={volume}
          />
        </div>
      </div>

      <section className="pi-diagram" aria-labelledby="pi-diagram-title">
        <h2 id="pi-diagram-title">Planet diagram</h2>
        <p className="pi-diagram-hint">
          Pick a P1 to P4 product to plan it and highlight its chain.
          <span className="pi-hover-only"> Hover any product to trace its chain.</span>
        </p>

        <div className="pi-columns">
          {categories.map((category, index) => (
            <div key={category} className="pi-column">
              <h3>{category}</h3>
              {piList
                .filter((pi) => pi.type === index + 1)
                .map((pi) =>
                  pi.type > 1 ? (
                    <button
                      type="button"
                      key={pi.id}
                      className={chipClass(pi)}
                      aria-pressed={selectedItem === pi.name}
                      onMouseEnter={() => handleHover(pi.id)}
                      onMouseLeave={() => handleHover(null)}
                      onFocus={() => handleHover(pi.id)}
                      onBlur={() => handleHover(null)}
                      onClick={() => handleSelection(pi)}
                    >
                      <img src={pi.icon} alt="" width={20} height={20} />
                      {pi.name}
                    </button>
                  ) : (
                    <div
                      key={pi.id}
                      className={chipClass(pi)}
                      onMouseEnter={() => handleHover(pi.id)}
                      onMouseLeave={() => handleHover(null)}
                    >
                      <img src={pi.icon} alt="" width={20} height={20} />
                      {pi.name}
                    </div>
                  )
                )}
            </div>
          ))}
        </div>

        <h3 className="pi-planets-title">Planets</h3>
        <div className="pi-planets">
          {piList
            .filter((pi) => pi.type === 0)
            .map((planet) => (
              <div
                key={planet.id}
                className={chipClass(planet, "pi-planet")}
                onMouseEnter={() => handleHover(planet.id)}
                onMouseLeave={() => handleHover(null)}
              >
                <img src={planet.icon} alt="" width={20} height={20} />
                {planet.name}
              </div>
            ))}
        </div>
      </section>
    </div>
  );
}
