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
  isSelectedForCraft, massUpdateStatus, needsFuel,
} from "../../utils/materials.mjs";

function Calculator(props) {
  const [isLoading, setIsLoading] = useState(false);
  const [transactionType, setTransactionType] = useState("sell");
  const [masterTransactionType, setMasterTransactionType] = useState("sell");
  
  useEffect(() => {
    if (!Array.isArray(props.materialsList) || props.materialsList.length === 0)
      return;

    const newCheckedStatus = {};

    props.materialsList.forEach((mat) => {
      const isChecked = massUpdateStatus(props.materialsList, mat.tier);
      newCheckedStatus["all_" + mat.tier] = isChecked;
    });

    props.setCheckedItems((prev) => ({ ...prev, ...newCheckedStatus }));
  }, [props.materialsList]); // Runs when materialsList changes

  // Display blueprint info window
  function displayCommon() {
    let volumeFormat = new Intl.NumberFormat();
    return (
      <>
        {!props.initialBlueprint.materialsList && (
          <div className="empty-state">
            <p className="empty-state-title">Pick a blueprint or reaction formula to start</p>
            <p>
              You&apos;ll get the full bill of materials, job costs and profit. In advanced mode, fill in the
              component and reaction structures to choose which parts to build yourself.
            </p>
          </div>
        )}

        {props.initialBlueprint.materialsList && (
          <>
            <div id="blueprintHeader">
              {/* Icon */}
              <div className="calc-header-icon">
                <img id="propimage" src={props.initialBlueprint.icon} alt="" width={64} height={64} />
                <div className="calc-header-name">{props.initialBlueprint.name}</div>
              </div>

              {/* Stats */}
              <div className="calc-header-stats">
                <div className="calc-stat-row">
                  <span className="calc-stat-label">Volume</span>
                  <span className="calc-stat-value">{volumeFormat.format(props.initialBlueprint.totalVolume)} m³</span>
                </div>
                <div className="calc-stat-row">
                  <span className="calc-stat-label">Craft cost</span>
                  <span className="calc-stat-value">
                    {"ISK " + formatIsk((transactionType === "sell"
                      ? props.initialBlueprint.sellCraftPrice
                      : props.initialBlueprint.buyCraftPrice
                    ))}
                  </span>
                </div>
                <div className="calc-stat-row">
                  <span className="calc-stat-label">Sell order</span>
                  <span className="calc-stat-value">
                    {"ISK " + formatIsk(props.initialBlueprint.totalSellPrice)}
                  </span>
                </div>
                <div className="calc-stat-row">
                  <span className="calc-stat-label">Buy order</span>
                  <span className="calc-stat-value">
                    {"ISK " + formatIsk(props.initialBlueprint.totalBuyPrice)}
                  </span>
                </div>
                <div className="calc-stat-row">
                  <span className="calc-stat-label">Profit</span>
                  <span className={`calc-stat-value fw-bold ${calculatePriceDifferences() < 0 ? "negativeprice" : "positiveprice"}`}>
                    {"ISK " + formatIsk(calculatePriceDifferences())}
                  </span>
                </div>
                <div className="calc-stat-row">
                  <span className="calc-stat-label">Margin</span>
                  <span className={`calc-stat-value fw-bold ${calculatePriceDifferences() < 0 ? "negativeprice" : "positiveprice"}`}>
                    {calculateMarginPercent().toFixed(2)} %
                  </span>
                </div>
              </div>

              {/* Actions + order type controls */}
              <div className="calc-header-actions">
                <Button
                  id="button-top"
                  variant="secondary"
                  className="w-100 mb-2"
                  onClick={() => handleMultiBuyCopy("copy_" + props.initialBlueprint.name)}
                >
                  {!props.isCopied["copy_" + props.initialBlueprint.name]
                    ? <><GiBasket /> Copy materials</>
                    : props.isCopied["copy_" + props.initialBlueprint.name] === "failed" ? "Copy failed" : "Copied"}
                </Button>

                <div className="calc-toggles-row">
                  <div className="calc-order-toggle">
                    <div className="calc-toggle-label">Sell item via</div>
                    <Form.Check type="radio" label="Sell order" value="sell"
                      id="inline-radio-master-1" checked={masterTransactionType === "sell"}
                      onChange={(e) => setMasterTransactionType(e.target.value)} />
                    <Form.Check type="radio" label="Buy order" value="buy"
                      id="inline-radio-master-2" checked={masterTransactionType === "buy"}
                      onChange={(e) => setMasterTransactionType(e.target.value)} />
                  </div>

                  <div className="calc-order-toggle">
                    <div className="calc-toggle-label">Buy mats via</div>
                    <Form.Check type="radio" label="Sell order" value="sell"
                      id="inline-radio-1" checked={transactionType === "sell"}
                      onChange={(e) => setTransactionType(e.target.value)} />
                    <Form.Check type="radio" label="Buy order" value="buy"
                      id="inline-radio-2" checked={transactionType === "buy"}
                      onChange={(e) => setTransactionType(e.target.value)} />
                  </div>
                </div>
              </div>
            </div>
            {generateOutputTables()}
            {needsFuel(props.materialsList) &&
              generateTable(props.materialsList, 105, true)}

            <Modal
              size="sm"
              className="loadingModal"
              centered={true}
              show={isLoading}
            >
              <span className="d-flex justify-content-center">
                <Spinner
                  as="span"
                  animation="border"
                  size="lg"
                  role="status"
                  aria-hidden="true"
                />
                <span className="loading">Loading</span>
              </span>
            </Modal>
          </>
        )}
      </>
    );
  }

  // Generate the material tables based on how many tiers are presented
  function generateOutputTables() {
    let index = 0;
    const tables = [];

    while (props.materialsList.filter((mat) => mat.tier == index).length > 0) {
      tables.push(
        <Fragment key={"tier_" + index}>{generateTable(
          props.materialsList.filter(
            (mat) => mat.tier == index && mat.selectedForCraft
          ),
          index + 1,
          false
        )}</Fragment>
      );
      index++;
    }
    return tables;
  }

  function handleCheck(material) {
    props.setCheckedItems((prev) => ({
      ...prev,
      [material.id]: !prev[material.id], // Toggle check state
    }));
    updateMaterialStats(material);
  }

  function handleMassCheck(tier) {
    const materials = props.materialsList
      .filter((mat) => mat.tier === tier - 1 && mat.isCreatable) // Filter by tier
      .flatMap((mat) => mat.materialsList)
      .filter(
        (mat) =>
          mat.isCreatable &&
          mat.activityId !== 105 &&
          ((!props.checkedItems[mat.id] &&
            !props.checkedItems["all_" + tier]) ||
            (props.checkedItems["all_" + tier] && props.checkedItems[mat.id]))
      )
      .reduce((acc, mat) => {
        const existing = acc.find((item) => item.name === mat.name);
        if (existing) {
          existing.quantity += mat.quantity; // Merge duplicates by summing quantity (if applicable)
        } else {
          acc.push({ ...mat });
        }
        return acc;
      }, []);
    props.setCheckedItems(
      (prev) =>
        materials.reduce(
          (acc, mat) => {
            acc[mat.id] = !prev[mat.id]; // Toggle check state
            return acc;
          },
          { ...prev }
        ) // Preserve previous state
    );
    if (materials.length != 0) {
      massUpdateMaterialStats(materials);
    }
    props.setCheckedItems((prev) => ({
      ...prev,
      ["all_" + tier]: !prev["all_" + tier], // Toggle check state
    }));
  }

  // GENERATE TABLE
  function generateTable(materialsList, tier, isFuel) {
    let volumeFormat = new Intl.NumberFormat();
    let priceFormat = new Intl.NumberFormat("en-US");
    const mergedMaterials = materialsList
      .flatMap((mat) =>
        mat.materialsList
          .filter((subMat) =>
            isFuel ? subMat.tier == 105 : subMat.tier !== 105
          ) // Exclude tier 105 materials
          .map((subMat) => ({
            ...subMat,
            parentName: mat.name,
            parentId: mat.id,
          }))
      )
      .reduce((acc, mat) => {
        const existing = acc.find((m) => m.name === mat.name);
        if (existing) {
          existing.quantity += mat.quantity; // Sum up the quantities
        } else {
          acc.push({ ...mat }); // Add new material
        }
        return acc;
      }, []);
    let totalVolume = mergedMaterials
      .map(
        (mat) => mat.volume * calculateQuantity(props.materialsList, mat.name)
      )
      .reduce((sum, volume) => sum + volume, 0);
    let totalBuyCost = mergedMaterials
      .map(
        (mat) =>
          (transactionType === "sell" ? mat.sellPrice : mat.buyPrice) *
          calculateQuantity(props.materialsList, mat.name)
      )
      .reduce((sum, price) => sum + price, 0);
    if (materialsList.length === 0) {
      return null; // or return undefined; based on your needs
    }
    return (
      <>
        {!isFuel && (
          <p>
            You will need the following parts to craft:{" "}
            {props.materialsList
              .filter((mat) => mat.tier === tier - 1 && mat.selectedForCraft)
              .map(
                (mat) =>
                  mat.name +
                  " x " +
                  (tier - 1 == 0
                    ? mat.quantity
                    : calculateQuantity(props.materialsList, mat.name))
              )
              .join(", ")}
          </p>
        )}
        {isFuel && <p>You will need the following Fuel Blocks </p>}
        <div style={{ overflowX: "auto" }}>
        <Table key={"tab_" + tier} bordered hover size="sm">
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th className="num">Quantity</th>
              <th className="num">Volume m³</th>
              <th className="num">Market Cost ISK (unit / total)</th>
              <th>Type</th>
              <th>Excess</th>
              <th>Buy / Craft</th>
            </tr>
          </thead>
          <tbody>
            {mergedMaterials.map(
              (mat, index) =>
                mat.quantity > 0 && (
                  <tr key={"tr_" + index}>
                    <td key={"td_img" + index}>
                      <img src={mat.icon} loading="lazy" alt={mat.name} />
                    </td>
                    {props.materialsList.some((bp) => bp.name === mat.name) ? (
                      <OverlayTrigger
                        placement="right"
                        overlay={
                          <Popover id={`popover-${mat.id}`}>
                            <Popover.Header as="h3">
                              Materials for {mat.name} x{" "}
                              {calculateQuantity(props.materialsList, mat.name)}
                            </Popover.Header>
                            <Popover.Body>
                              <Table striped bordered hover size="sm">
                                <thead>
                                  <tr>
                                    <th>Material</th>
                                    <th>Quantity</th>
                                  </tr>
                                </thead>
                                <tbody>{showTooltipTableInfo(mat)}</tbody>
                              </Table>
                            </Popover.Body>
                          </Popover>
                        }
                      >
                        <td key={`td_name_${index}`}>{mat.name}</td>
                      </OverlayTrigger>
                    ) : (
                      <td key={`td_name_${index}`}>{mat.name}</td>
                    )}
                    <td key={"td_quant" + index} className="num">
                      {volumeFormat.format(
                        calculateQuantity(props.materialsList, mat.name)
                      )}
                    </td>
                    <td key={"td_vol" + index} className="num">
                      {volumeFormat.format(
                        mat.volume *
                          calculateQuantity(props.materialsList, mat.name)
                      )}
                    </td>
                    <td key={"td_price" + index} className="num">
                      {formatIsk(
                        transactionType === "sell"
                          ? mat.sellPrice
                          : mat.buyPrice
                      )}{" "}
                      /{" "}
                      {formatIsk(
                        (transactionType === "sell"
                          ? mat.sellPrice
                          : mat.buyPrice) *
                          calculateQuantity(props.materialsList, mat.name)
                      )}
                    </td>
                    <td key={"td_activity" + index}>
                      {mat.activityId == 1
                        ? "component"
                        : mat.activityId == 11
                        ? "reaction"
                        : mat.activityId == 105
                        ? "fuel"
                        : "none"}
                    </td>
                    <td key={"td_excess" + index} className="num">{getExcess(props.materialsList, mat)}</td>
                    <td key={"td_checkBox" + index}>
                      <OverlayTrigger
                        placement="right" // Position of tooltip
                        overlay={
                          !props.advancedMode ? (
                            <Tooltip id="checkbox-tooltip">
                              Enter Advanced mode and fill required
                              Component/Reaction Structure form to enable.
                            </Tooltip>
                          ) : mat.isCreatable ? (
                            mat.activityId == 105 ? (
                              <Tooltip id="checkbox-tooltip">
                                Fuel support is coming soon
                              </Tooltip>
                            ) : checkFormDataStatus(mat.activityId) ? (
                              <Tooltip id="checkbox-tooltip">
                                Click to add/remove item from crafting
                                calculations
                              </Tooltip>
                            ) : (
                              <Tooltip id="checkbox-tooltip">
                                Fill in the component/reaction structure to
                                Enable
                              </Tooltip>
                            )
                          ) : (
                            <Tooltip id="checkbox-tooltip">
                              Item not craftable
                            </Tooltip>
                          )
                        }
                      >
                        <span>
                          <Form.Check
                            role={mat.isCreatable ? "button" : ""}
                            checked={isSelectedForCraft(props.materialsList, mat)}
                            disabled={
                              !props.advancedMode ||
                              !mat.isCreatable ||
                              !checkFormDataStatus(mat.activityId) ||
                              mat.tier == 105
                            }
                            id={mat.id}
                            key={"key_" + mat.id}
                            type="switch"
                            onChange={() => handleCheck(mat)}
                          />
                        </span>
                      </OverlayTrigger>
                    </td>
                  </tr>
                )
            )}
            <tr className="calc-total-row">
              <td></td>
              <td colSpan={2}>Materials</td>
              <td className="num">{formatNumber(totalVolume) + " m³"}</td>
              <td className="num calc-total-value">ISK {formatIsk(totalBuyCost)}</td>
              <td colSpan={2}></td>
              <td>
                <OverlayTrigger
                  placement="right" // Position of tooltip
                  overlay={
                    !props.advancedMode ? (
                      <Tooltip id="checkbox-tooltip">
                        Enter Advanced mode and fill Required Component/Reaction
                        Structure to enable.
                      </Tooltip>
                    ) : tier == 105 ? (
                      <Tooltip id="checkbox-tooltip">
                        Fuel support is coming soon
                      </Tooltip>
                    ) : isMassUpdateClickable(props.materialsList, tier) ? (
                      checkFormDataStatusForMulti(tier) ? (
                        <Tooltip id="checkbox-tooltip">
                          Fill Required Component/Reaction Structure.
                        </Tooltip>
                      ) : (
                        <Tooltip id="checkbox-tooltip">
                          Click to add/remove all items from crafting
                          calculations
                        </Tooltip>
                      )
                    ) : (
                      <Tooltip id="checkbox-tooltip">
                        No craftable materials
                      </Tooltip>
                    )
                  }
                >
                  <span>
                    <Form.Check
                      disabled={
                        !props.advancedMode ||
                        !isMassUpdateClickable(props.materialsList, tier) ||
                        checkFormDataStatusForMulti(tier) ||
                        tier == 105
                      }
                      key={"key_check" + tier}
                      checked={props.checkedItems["all_" + tier]}
                      type="switch"
                      onChange={() => handleMassCheck(tier)}
                    />
                  </span>
                </OverlayTrigger>
              </td>
            </tr>
            <tr className="calc-total-row">
              <td></td>
              <td colSpan={3}>Job costs (installation + taxes)</td>
              <OverlayTrigger
                placement="right"
                overlay={
                  <Popover id={`popover-costs${tier}`}>
                    <Popover.Header as="h3">Job Costs</Popover.Header>
                    <Popover.Body>
                      <Table striped bordered hover size="sm">
                        <thead>
                          <tr>
                            <th>Material</th>
                            <th>Job Costs</th>
                          </tr>
                        </thead>
                        <tbody>
                          {showTableJobCosts(tier)}
                          <tr>
                            <td>Total</td>
                            <td>
                              {"ISK " + formatIsk(calculateJobCosts(props.materialsList, tier))}
                            </td>
                          </tr>
                        </tbody>
                      </Table>
                    </Popover.Body>
                  </Popover>
                }
              >
                <td className="num calc-total-value">ISK {formatIsk(calculateJobCosts(props.materialsList, tier))}</td>
              </OverlayTrigger>
              <td colSpan={3}></td>
            </tr>
          </tbody>
        </Table>
        </div>
      </>
    );
  }

  // COPY FUNCTION

  async function handleMultiBuyCopy(id) {
    try {
      await navigator.clipboard.writeText(
generateCopyText(props.materialsList, props.materialsList.filter((mat) => mat.selectedForCraft))
      );
      props.setIsCopied({ [id]: true });
    } catch (error) {
      console.error("Error copying text: ", error);
      props.setIsCopied({ [id]: "failed" });
    }
    // back to "Copy Mats" after 2 seconds
    setTimeout(() => props.setIsCopied({ [id]: false }), 2000);
  }

  // the advanced-mode structure settings for one material: reaction settings for reactions, component ones otherwise
  function jobSettings(material) {
    const isReaction = material.activityId === 11;
    const form = isReaction ? props.formDataReaction : props.formDataPart;
    return {
      requestId: props.requestId,
      blueprintName: material.name,
      tier: material.tier,
      blueprintMe: isReaction ? 0 : form.blueprintMe,
      building: form.building,
      buildingRig: form.buildingRig,
      system: form.system,
      facilityTax: form.facilityTax,
    };
  }

  // HELPING FUNCTIONS
  async function updateMaterialStats(material) {
    setIsLoading(true);
    const request = jobSettings(material);
    try {
      const response = await publicApi.post("update-type", request);
      props.setMaterialsList(response.data.blueprintResult);
      props.setInitialBlueprint(response.data.blueprintResult[0]);
    } catch (error) {
      console.error("Error updating material stats:", error);
     // navigate("/error", { state: { message: error.message } });
    } finally {
      setIsLoading(false);
    }
}

  function calculatePriceDifferences() {
    return (
      (masterTransactionType === "sell"
        ? props.initialBlueprint.totalSellPrice
        : props.initialBlueprint.totalBuyPrice) -
      (transactionType === "sell"
        ? props.initialBlueprint.sellCraftPrice
        : props.initialBlueprint.buyCraftPrice)
    );
  }

  function calculateMarginPercent() {
    const price =
      masterTransactionType === "sell"
        ? props.initialBlueprint.totalSellPrice
        : props.initialBlueprint.totalBuyPrice;
    if (!price) return 0;
    const craftPrice =
      transactionType === "sell"
        ? props.initialBlueprint.sellCraftPrice
        : props.initialBlueprint.buyCraftPrice;
    return ((price - craftPrice) / price) * 100;
  }

  async function massUpdateMaterialStats(materials) {
    setIsLoading(true);
    const requests = materials.map(jobSettings);
    try {
      const response = await publicApi.post("mass-update-type",
        requests
      );
      props.setMaterialsList(response.data.blueprintResult);
      props.setInitialBlueprint(response.data.blueprintResult[0]);
      } catch (error) {
      console.error("Error updating material stats:", error);
     // navigate("/error", { state: { message: error.message } });
    } finally {
      setIsLoading(false);
    }
  }

  function showTooltipTableInfo(mat) {
    const foundMaterial = props.materialsList.find(
      (bp) => bp.name === mat.name
    );

    if (!foundMaterial || !foundMaterial.materialsList?.length) {
      return (
        <tr>
          <td colSpan="2">No materials available</td>
        </tr>
      );
    }

    return foundMaterial.materialsList.map((m) => (
      <tr key={m.id}>
        <td>
          <img src={m.icon} loading="lazy" alt={m.name} />
          {m.name}
        </td>
        <td>{m.quantity}</td>
      </tr>
    ));
  }

  function showTableJobCosts(tier) {
    return props.materialsList
      .filter((mat) => mat.tier === tier - 1)
      .map((m) => (
        <tr key={m.id}>
          <td>{m.name}</td>
          <td>
            {"ISK " + formatIsk(m.industryCosts)}
          </td>
        </tr>
      ));
  }

  function checkFormDataStatusForMulti(tier) {
    const materials = props.materialsList
      .filter((mat) => mat.tier === tier - 1)
      .flatMap((mat) => mat.materialsList)
      .filter(
        (mat) =>
          mat.isCreatable && (mat.activityId === 11 || mat.activityId === 1)
      );

    const hasActivity1 = materials.some(
      (mat) => mat.isCreatable && mat.activityId === 1
    )
      ? materials.some(
          (mat) =>
            mat.isCreatable &&
            mat.activityId === 1 &&
            checkFormDataStatus(mat.activityId)
        )
      : true;
    const hasActivity11 = materials.some(
      (mat) => mat.isCreatable && mat.activityId === 11
    )
      ? materials.some(
          (mat) =>
            mat.isCreatable &&
            mat.activityId === 11 &&
            checkFormDataStatus(mat.activityId)
        )
      : true;

    return !(hasActivity1 && hasActivity11);
  }
  function checkFormDataStatus(activity) {
    return activity === 11
      ? props.formDataReaction != null &&
          props.formDataReaction.building != null &&
          props.formDataReaction.buildingRig != null &&
          props.formDataReaction.system != null &&
          props.formDataReaction.facilityTax != null
      : props.formDataPart != null &&
          props.formDataPart.building != null &&
          props.formDataPart.buildingRig != null &&
          props.formDataPart.system != null &&
          props.formDataPart.facilityTax != null &&
          props.formDataPart.blueprintMe != null;
  }

  return (
    <>
      {props.errorMessage ? (
        <Alert variant="danger" className="mt-0">{props.errorMessage}</Alert>
      ) : (
        displayCommon()
      )}
    </>
  );
}
export default Calculator;
