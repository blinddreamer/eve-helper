"use client";
import { useState } from "react";
import { Table, Button, Spinner, Form } from "react-bootstrap";
import { formatIsk, formatNumber } from "../../utils/format";

const stat = (label, value, className) => (
  <div className="appr-stat-card">
    <div className="appr-stat-card-label">{label}</div>
    <div className={`appr-stat-card-value ${className}`}>
      {formatIsk(value || 0)} <span className="appr-stat-card-unit">ISK</span>
    </div>
  </div>
);

function AppraisalReprocess({ reprocessData, reprocessLoading, loadReprocess, uuid }) {
  const [efficiency, setEfficiency] = useState("87.5"); // the raw text, so the box can be cleared while typing
  const percent = Number(efficiency);
  const valid = efficiency !== "" && percent >= 1 && percent <= 100;

  if (!uuid) {
    return <div className="appr-tab-empty">Submit an appraisal first to see reprocess values.</div>;
  }

  return (
    <div className="appr-tab-content">
      {/* Controls */}
      <div className="appr-reprocess-controls">
        <Form.Group className="d-flex align-items-center gap-2">
          <Form.Label className="mb-0" style={{ whiteSpace: "nowrap", fontSize: "0.72rem", color: "var(--bs-secondary-color)" }}>
            Efficiency %
          </Form.Label>
          <Form.Control
            type="number" min={1} max={100} step={0.5}
            value={efficiency}
            onChange={(e) => setEfficiency(e.target.value)}
            isInvalid={!valid}
            style={{ width: 80 }}
          />
        </Form.Group>
        <Button variant="secondary" size="sm" onClick={() => loadReprocess(percent / 100)} disabled={reprocessLoading || !valid}>
          {reprocessLoading
            ? <><Spinner as="span" animation="border" size="sm" /> Calculating…</>
            : reprocessData ? "Recalculate" : "Calculate"}
        </Button>
      </div>

      {reprocessData && reprocessData.materials.length === 0 && (
        <div className="appr-tab-empty">None of these items can be reprocessed.</div>
      )}

      {reprocessData && reprocessData.materials.length > 0 && (
        <>
          {/* Summary */}
          <div className="appr-stat-cards mb-3">
            {stat("Buy value", reprocessData.totalBuy, "appr-buy")}
            {stat("Split value", reprocessData.totalSplit, "appr-split")}
            {stat("Sell value", reprocessData.totalSell, "appr-sell")}
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Efficiency</div>
              <div className="appr-stat-card-value">{(reprocessData.efficiency * 100).toFixed(1)}%</div>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <Table bordered hover size="sm" className="appr-table">
              <thead>
                <tr>
                  <th><span className="visually-hidden">Icon</span></th>
                  <th>Material</th>
                  <th className="num">Quantity</th>
                  <th className="num">Buy / unit</th>
                  <th className="num">Sell / unit</th>
                  <th className="num">Total buy</th>
                  <th className="num">Total sell</th>
                </tr>
              </thead>
              <tbody>
                {reprocessData.materials.map((mat, i) => (
                  <tr key={i}>
                    <td><img src={mat.icon} loading="lazy" alt="" /></td>
                    <td>{mat.name}</td>
                    <td className="num">{formatNumber(mat.quantity)}</td>
                    <td className="num">{formatIsk(mat.buyPrice)}</td>
                    <td className="num">{formatIsk(mat.sellPrice)}</td>
                    <td className="num appr-buy">{formatIsk(mat.totalBuy)}</td>
                    <td className="num appr-sell">{formatIsk(mat.totalSell)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}
export default AppraisalReprocess;
