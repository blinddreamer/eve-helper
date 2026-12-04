import { useState, useEffect, Fragment } from "react";
import Table from "react-bootstrap/Table";
import Alert from "react-bootstrap/Alert";
import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Spinner from "react-bootstrap/Spinner";
import Modal from "react-bootstrap/Modal";
import { OverlayTrigger, Tooltip, Popover } from "react-bootstrap";
import { GiBasket } from "react-icons/gi";
import { publicApi } from "../../utils/axios";
import { formatIsk, formatNumber } from "../../utils/format";
import {
  calculateQuantity, calculateJobCosts, generateCopyText, getExcess, isMassUpdateClickable,
  isSelectedForCraft, massUpdateStatus, mergeByName, needsFuel,
} from "../../utils/materials.mjs";

const REACTION = 11;
const FUEL = 105; // fuel blocks: activity id, and the tier their table uses
// anything without a build activity is bought as-is
const ACTIVITY = { 1: "component", [REACTION]: "reaction", [FUEL]: "fuel" };
const activityLabel = (id) => ACTIVITY[id] ?? "material";
const ENABLE_ADVANCED = "Turn on advanced mode and fill in the component or reaction structure to enable.";

// The advanced-mode fields a job needs before it can be recalculated
const FORM_FIELDS = ["building", "buildingRig", "system", "facilityTax"];

// Hover/focus tooltip around a control
function Hint({ text, children }) {
  return (
    <OverlayTrigger placement="right" overlay={<Tooltip>{text}</Tooltip>}>
      <span>{children}</span>
    </OverlayTrigger>
  );
}

function Calculator(props) {
  const { materialsList: list, initialBlueprint: blueprint, checkedItems, setCheckedItems, advancedMode, setAdvancedMode } = props;
  const [isLoading, setIsLoading] = useState(false);
  const [matsVia, setMatsVia] = useState("sell"); // buy materials from sell or buy orders
  const [sellVia, setSellVia] = useState("sell"); // sell the product into sell or buy orders
  const [copyState, setCopyState] = useState(null); // null | "copied" | "failed"
  const [recalcError, setRecalcError] = useState(null);

  const unitPrice = (m) => (matsVia === "sell" ? m.sellPrice : m.buyPrice);

  // keep each tier's "build all" switch in step with the list the backend returns
  useEffect(() => {
    if (!Array.isArray(list) || list.length === 0) return;
    const status = {};
    for (const tier of new Set(list.map((m) => m.tier))) status["all_" + tier] = massUpdateStatus(list, tier);
    setCheckedItems((prev) => ({ ...prev, ...status }));
  }, [list, setCheckedItems]);

  if (props.errorMessage) return <Alert variant="danger" className="mt-0">{props.errorMessage}</Alert>;

  if (!blueprint.materialsList) {
    return (
      <div className="empty-state">
        <p className="empty-state-title">Pick a blueprint or reaction formula to start</p>
        <p>
          You&apos;ll get the full bill of materials, job costs and profit. In advanced mode, fill in the
          component and reaction structures to choose which parts to build yourself.
        </p>
      </div>
    );
  }

  // ── advanced-mode form state ──────────────────────────────────────────

  function formReady(activityId) {
    const form = activityId === REACTION ? props.formDataReaction : props.formDataPart;
    const fields = activityId === REACTION ? FORM_FIELDS : [...FORM_FIELDS, "blueprintMe"];
    return form != null && fields.every((f) => form[f] != null);
  }

  // a tier's inputs include components or reactions whose structure form isn't filled in
  function formsMissing(tier) {
    const inputs = list.filter((m) => m.tier === tier - 1).flatMap((m) => m.materialsList).filter((m) => m.isCreatable);
    return [1, REACTION].some((act) => inputs.some((m) => m.activityId === act) && !formReady(act));
  }

  function rowHint(mat) {
    if (!advancedMode) return ENABLE_ADVANCED;
    if (!mat.isCreatable) return "Not craftable";
    if (mat.activityId === FUEL) return "Fuel support is coming soon";
    return formReady(mat.activityId)
      ? "Switch on to build this yourself instead of buying it"
      : "Fill in the component or reaction structure to enable.";
  }

  function tierHint(tier) {
    if (!advancedMode) return ENABLE_ADVANCED;
    if (!isMassUpdateClickable(list, tier)) return "No craftable materials";
    return formsMissing(tier)
      ? "Fill in the component or reaction structure to enable."
      : "Switch on to build every item in this table yourself";
  }

  // ── actions ───────────────────────────────────────────────────────────

  function jobSettings(material) {
    const isReaction = material.activityId === REACTION;
    const form = isReaction ? props.formDataReaction : props.formDataPart;
    return {
      requestId: props.requestId,
      blueprintName: material.name,
      tier: material.tier,
      blueprintMe: isReaction ? 0 : form.blueprintMe, // reactions have no ME
      building: form.building,
      buildingRig: form.buildingRig,
      system: form.system,
      facilityTax: form.facilityTax,
    };
  }

  // the switches flip before the request; on failure put them back so the next toggle starts from the truth
  async function recalculate(url, body, checkedBefore) {
    setIsLoading(true);
    setRecalcError(null);
    try {
      const { data } = await publicApi.post(url, body);
      props.setMaterialsList(data.blueprintResult);
      props.setInitialBlueprint(data.blueprintResult[0]);
    } catch (error) {
      console.error("Error updating material stats:", error);
      setCheckedItems(checkedBefore);
      setRecalcError(error.response?.data?.message || "Couldn't recalculate. Try again in a moment.");
    } finally {
      setIsLoading(false);
    }
  }

  function toggleBuild(material) {
    setCheckedItems((prev) => ({ ...prev, [material.id]: !prev[material.id] }));
    recalculate("update-type", jobSettings(material), checkedItems);
  }

  // flip every buildable input of the tier that's still in the same state as the tier switch
  function toggleBuildAll(tier) {
    const all = !!checkedItems["all_" + tier];
    const materials = mergeByName(
      list
        .filter((m) => m.tier === tier - 1 && m.isCreatable)
        .flatMap((m) => m.materialsList)
        .filter((m) => m.isCreatable && m.activityId !== FUEL && !!checkedItems[m.id] === all)
    );
    setCheckedItems((prev) => {
      const next = { ...prev, ["all_" + tier]: !prev["all_" + tier] };
      materials.forEach((m) => { next[m.id] = !prev[m.id]; });
      return next;
    });
    if (materials.length) recalculate("mass-update-type", materials.map(jobSettings), checkedItems);
  }

  async function copyMaterials() {
    try {
      await navigator.clipboard.writeText(generateCopyText(list, list.filter((m) => m.selectedForCraft)));
      setCopyState("copied");
    } catch (error) {
      console.error("Error copying text: ", error);
      setCopyState("failed");
    }
    setTimeout(() => setCopyState(null), 2000);
  }

  // ── tables ────────────────────────────────────────────────────────────

  function inputsPopover(mat, needed) {
    const inputs = list.find((b) => b.name === mat.name)?.materialsList || [];
    return (
      <Popover id={`popover-${mat.id}`}>
        <Popover.Header as="h3">Materials for {mat.name} × {formatNumber(needed)}</Popover.Header>
        <Popover.Body>
          <Table striped bordered hover size="sm">
            <thead><tr><th>Material</th><th className="num">Quantity</th></tr></thead>
            <tbody>
              {inputs.length === 0 && <tr><td colSpan="2">No materials available</td></tr>}
              {inputs.map((m) => (
                <tr key={m.id}>
                  <td><img src={m.icon} loading="lazy" alt="" />{m.name}</td>
                  <td className="num">{formatNumber(m.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Popover.Body>
      </Popover>
    );
  }

  function jobCostsPopover(tier) {
    return (
      <Popover id={`popover-costs${tier}`}>
        <Popover.Header as="h3">Job costs</Popover.Header>
        <Popover.Body>
          <Table striped bordered hover size="sm">
            <thead><tr><th>Item</th><th className="num">Job cost</th></tr></thead>
            <tbody>
              {list.filter((m) => m.tier === tier - 1).map((m) => (
                <tr key={m.id}><td>{m.name}</td><td className="num">ISK {formatIsk(m.industryCosts)}</td></tr>
              ))}
              <tr><td>Total</td><td className="num">ISK {formatIsk(calculateJobCosts(list, tier))}</td></tr>
            </tbody>
          </Table>
        </Popover.Body>
      </Popover>
    );
  }

  // blueprints: the ones whose inputs this table lists; tier: 1-based table tier (FUEL for the fuel table)
  function materialTable(blueprints, tier, isFuel) {
    if (blueprints.length === 0) return null;
    const rows = mergeByName(
      blueprints.flatMap((b) => b.materialsList.filter((m) => (m.tier === FUEL) === isFuel))
    )
      .filter((m) => m.quantity > 0)
      .map((m) => ({ ...m, needed: calculateQuantity(list, m.name) }));
    const totalVolume = rows.reduce((sum, m) => sum + m.volume * m.needed, 0);
    const totalCost = rows.reduce((sum, m) => sum + unitPrice(m) * m.needed, 0);
    const parts = list
      .filter((m) => m.tier === tier - 1 && m.selectedForCraft)
      .map((m) => `${m.name} × ${formatNumber(tier === 1 ? m.quantity : calculateQuantity(list, m.name))}`);

    return (
      <>
        <p>{isFuel ? "Fuel blocks needed:" : `To build ${parts.join(", ")} you need:`}</p>
        <div className="table-scroll">
          <Table bordered hover size="sm">
            <thead>
              <tr>
                <th><span className="visually-hidden">Icon</span></th>
                <th>Item</th>
                <th className="num">Quantity</th>
                <th className="num">Volume m³</th>
                <th className="num">Unit ISK</th>
                <th className="num">Total ISK</th>
                <th>Type</th>
                <th className="num">Excess</th>
                {advancedMode && <th>Build</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((mat) => {
                const nameCell = <td>{mat.name}</td>;
                return (
                  <tr key={mat.name}>
                    <td><img src={mat.icon} loading="lazy" alt="" /></td>
                    {list.some((b) => b.name === mat.name)
                      ? <OverlayTrigger placement="right" overlay={inputsPopover(mat, mat.needed)}>{nameCell}</OverlayTrigger>
                      : nameCell}
                    <td className="num">{formatNumber(mat.needed)}</td>
                    <td className="num">{formatNumber(mat.volume * mat.needed)}</td>
                    <td className="num">{formatIsk(unitPrice(mat))}</td>
                    <td className="num">{formatIsk(unitPrice(mat) * mat.needed)}</td>
                    <td>{activityLabel(mat.activityId)}</td>
                    <td className="num">{getExcess(list, mat)}</td>
                    {advancedMode && <td>
                      <Hint text={rowHint(mat)}>
                        <Form.Check
                          type="switch"
                          id={mat.id}
                          aria-label={`Build ${mat.name}`}
                          checked={isSelectedForCraft(list, mat)}
                          disabled={!advancedMode || !mat.isCreatable || !formReady(mat.activityId) || mat.tier === FUEL}
                          onChange={() => toggleBuild(mat)}
                        />
                      </Hint>
                    </td>}
                  </tr>
                );
              })}
              <tr className="calc-total-row">
                <td></td>
                <td colSpan={2}>Materials</td>
                <td className="num">{formatNumber(totalVolume)} m³</td>
                <td></td>
                <td className="num calc-total-value">{formatIsk(totalCost)}</td>
                <td colSpan={2}></td>
                {advancedMode && <td>
                  {/* fuel can't be built yet, so its table has no "build all" switch or job costs */}
                  {!isFuel && (
                    <Hint text={tierHint(tier)}>
                      <Form.Check
                        type="switch"
                        aria-label="Build everything in this table"
                        checked={!!checkedItems["all_" + tier]}
                        disabled={!advancedMode || !isMassUpdateClickable(list, tier) || formsMissing(tier)}
                        onChange={() => toggleBuildAll(tier)}
                      />
                    </Hint>
                  )}
                </td>}
              </tr>
              {!isFuel && (
                <tr className="calc-total-row">
                  <td></td>
                  <td colSpan={4}>Job costs (installation + taxes)</td>
                  <OverlayTrigger placement="right" overlay={jobCostsPopover(tier)}>
                    <td className="num calc-total-value">{formatIsk(calculateJobCosts(list, tier))}</td>
                  </OverlayTrigger>
                  <td colSpan={advancedMode ? 3 : 2}></td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      </>
    );
  }

  // ── summary ───────────────────────────────────────────────────────────

  const salePrice = sellVia === "sell" ? blueprint.totalSellPrice : blueprint.totalBuyPrice;
  const craftPrice = matsVia === "sell" ? blueprint.sellCraftPrice : blueprint.buyCraftPrice;
  const profit = salePrice - craftPrice;
  const margin = salePrice ? (profit / salePrice) * 100 : 0;
  const profitClass = `calc-stat-value fw-bold ${profit < 0 ? "negativeprice" : "positiveprice"}`;

  const tiers = [];
  for (let t = 0; list.some((m) => m.tier === t); t++) tiers.push(t);

  const orderToggle = (label, name, value, setValue) => (
    <div className="calc-order-toggle">
      <div className="calc-toggle-label">{label}</div>
      {["sell", "buy"].map((v) => (
        <Form.Check
          key={v}
          type="radio"
          id={`${name}-${v}`}
          name={name}
          label={v === "sell" ? "Sell order" : "Buy order"}
          value={v}
          checked={value === v}
          onChange={(e) => setValue(e.target.value)}
        />
      ))}
    </div>
  );

  return (
    <>
      <div id="blueprintHeader">
        <div className="calc-header-icon">
          <img id="propimage" src={blueprint.icon} alt="" width={64} height={64} />
          <div className="calc-header-name">{blueprint.name}</div>
        </div>

        <dl className="calc-header-stats">
          {[
            ["Volume", `${formatNumber(blueprint.totalVolume)} m³`],
            ["Craft cost", `ISK ${formatIsk(craftPrice)}`],
            ["Sell order", `ISK ${formatIsk(blueprint.totalSellPrice)}`],
            ["Buy order", `ISK ${formatIsk(blueprint.totalBuyPrice)}`],
          ].map(([label, value]) => (
            <div className="calc-stat-row" key={label}>
              <dt className="calc-stat-label">{label}</dt>
              <dd className="calc-stat-value">{value}</dd>
            </div>
          ))}
          <div className="calc-stat-row">
            <dt className="calc-stat-label">Profit</dt>
            <dd className={profitClass}>ISK {formatIsk(profit)}</dd>
          </div>
          <div className="calc-stat-row">
            <dt className="calc-stat-label">Margin</dt>
            <dd className={profitClass}>{margin.toFixed(2)} %</dd>
          </div>
        </dl>

        <div className="calc-header-actions">
          <Button id="button-top" variant="secondary" className="w-100 mb-2" onClick={copyMaterials}>
            {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : <><GiBasket /> Copy materials</>}
          </Button>
          <div className="calc-toggles-row">
            {orderToggle("Sell item via", "sell-via", sellVia, setSellVia)}
            {orderToggle("Buy mats via", "mats-via", matsVia, setMatsVia)}
          </div>
        </div>
      </div>

      {!advancedMode && list.some((m) => m.isCreatable && m.tier !== FUEL) && (
        <p className="calc-build-prompt">
          Some of these can be built instead of bought.{" "}
          <button type="button" className="link-button" onClick={() => setAdvancedMode(true)}>
            Turn on advanced mode
          </button>{" "}
          to choose which.
        </p>
      )}

      {recalcError && (
        <Alert variant="danger" dismissible onClose={() => setRecalcError(null)}>{recalcError}</Alert>
      )}

      {tiers.map((t) => (
        <Fragment key={t}>{materialTable(list.filter((m) => m.tier === t && m.selectedForCraft), t + 1, false)}</Fragment>
      ))}
      {needsFuel(list) && materialTable(list.filter((m) => m.selectedForCraft), FUEL, true)}

      <Modal size="sm" className="loadingModal" centered show={isLoading}>
        <span className="d-flex justify-content-center">
          <Spinner as="span" animation="border" size="lg" role="status" aria-hidden="true" />
          <span className="loading">Loading</span>
        </span>
      </Modal>
    </>
  );
}

export default Calculator;
