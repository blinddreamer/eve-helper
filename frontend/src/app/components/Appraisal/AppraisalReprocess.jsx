"use client";
import { useState } from "react";
import { Table, Button, Spinner, Form } from "react-bootstrap";
import { formatCompact as formatPrice, formatIsk, formatNumber } from "../../utils/format";

function AppraisalReprocess({ reprocessData, reprocessLoading, loadReprocess, uuid }) {
  const [efficiency, setEfficiency] = useState(87.5);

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
            onChange={(e) => setEfficiency(parseFloat(e.target.value))}
            style={{ width: 80 }}
          />
        </Form.Group>
        <Button variant="secondary" size="sm" onClick={() => loadReprocess(efficiency / 100)} disabled={reprocessLoading}>
          {reprocessLoading
            ? <><Spinner as="span" animation="border" size="sm" /> Calculating…</>
            : reprocessData ? "Recalculate" : "Calculate"}
        </Button>
      </div>

      {reprocessData && reprocessData.materials.length === 0 && (
        <div className="appr-tab-empty">No reprocess data — make sure invTypeMaterials SDE table is populated.</div>
      )}

      {reprocessData && reprocessData.materials.length > 0 && (
        <>
          {/* Summary */}
          <div className="appr-stat-cards mb-3">
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Sell Value</div>
              <div className="appr-stat-card-value appr-sell">{formatPrice(reprocessData.totalSell)}</div>
            </div>
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Split Value</div>
              <div className="appr-stat-card-value appr-split">{formatPrice(reprocessData.totalSplit)}</div>
            </div>
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Buy Value</div>
              <div className="appr-stat-card-value appr-buy">{formatPrice(reprocessData.totalBuy)}</div>
            </div>
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Efficiency</div>
              <div className="appr-stat-card-value">{(reprocessData.efficiency * 100).toFixed(1)}%</div>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <Table bordered hover size="sm" className="appr-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Material</th>
                  <th className="num">Quantity</th>
                  <th className="num">Sell / unit</th>
                  <th className="num">Buy / unit</th>
                  <th className="num">Total Sell</th>
                  <th className="num">Total Buy</th>
                </tr>
              </thead>
              <tbody>
                {reprocessData.materials.map((mat, i) => (
                  <tr key={i}>
                    <td><img src={mat.icon} loading="lazy" alt={mat.name} /></td>
                    <td>{mat.name}</td>
                    <td className="num">{formatNumber(mat.quantity)}</td>
                    <td className="num">{formatIsk(mat.sellPrice)}</td>
                    <td className="num">{formatIsk(mat.buyPrice)}</td>
                    <td className="num appr-sell">{formatIsk(mat.totalSell)}</td>
                    <td className="num appr-buy">{formatIsk(mat.totalBuy)}</td>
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
