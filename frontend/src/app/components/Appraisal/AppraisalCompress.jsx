"use client";
import { Table, Button, Spinner } from "react-bootstrap";
import { formatCompact, formatIsk, formatNumber } from "../../utils/format";

const formatVol = (v) => formatCompact(v || 0);

function AppraisalCompress({ compressData, compressLoading, loadCompress, uuid }) {

  if (!uuid) {
    return <div className="appr-tab-empty">Submit an appraisal first to see compression options.</div>;
  }

  return (
    <div className="appr-tab-content">
      {!compressData && (
        <div className="appr-tab-empty">
          <Button variant="secondary" onClick={loadCompress} disabled={compressLoading}>
            {compressLoading
              ? <><Spinner as="span" animation="border" size="sm" /> Calculating…</>
              : "Calculate Compression"}
          </Button>
        </div>
      )}

      {compressData && compressData.items.length === 0 && (
        <div className="appr-tab-empty">No compressible items found in this appraisal.</div>
      )}

      {compressData && compressData.items.length > 0 && (
        <>
          {/* Volume summary */}
          <div className="appr-stat-cards mb-3">
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Original volume</div>
              <div className="appr-stat-card-value">{formatVol(compressData.totalOriginalVolume)} m³</div>
            </div>
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Compressed volume</div>
              <div className="appr-stat-card-value">{formatVol(compressData.totalCompressedVolume)} m³</div>
            </div>
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Volume saved</div>
              <div className="appr-stat-card-value">{formatVol(compressData.totalVolumeSaved)} m³</div>
            </div>
            <div className="appr-stat-card">
              <div className="appr-stat-card-label">Reduction</div>
              <div className="appr-stat-card-value">
                {compressData.totalOriginalVolume > 0
                  ? ((compressData.totalVolumeSaved / compressData.totalOriginalVolume) * 100).toFixed(1) + "%"
                  : "—"}
              </div>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <Table bordered hover size="sm" className="appr-table">
              <thead>
                <tr>
                  <th><span className="visually-hidden">Icon</span></th>
                  <th>Compressed item</th>
                  <th className="num">Qty</th>
                  <th className="num">Remainder</th>
                  <th className="num">Volume saved</th>
                  <th className="num">Buy</th>
                  <th className="num">Sell</th>
                </tr>
              </thead>
              <tbody>
                {compressData.items.map((item, i) => (
                  <tr key={i}>
                    <td><img src={item.compressedIcon} loading="lazy" alt="" /></td>
                    <td>
                      <div>{item.compressedName}</div>
                      <div style={{ fontSize: "0.65rem", color: "var(--bs-secondary-color)" }}>
                        from {formatNumber(item.originalQuantity)} {item.originalName}
                      </div>
                    </td>
                    <td className="num">{formatNumber(item.compressedQuantity)}</td>
                    <td className="num" style={{ color: item.remainder > 0 ? "var(--bs-secondary-color)" : "inherit" }}>
                      {item.remainder > 0 ? `${formatNumber(item.remainder)} uncompressed` : "—"}
                    </td>
                    <td className="num">{formatVol(item.volumeSaved)} m³</td>
                    <td className="num">{formatIsk(item.compressedBuyPrice)}</td>
                    <td className="num">{formatIsk(item.compressedSellPrice)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>

          <Button variant="outline-secondary" size="sm" className="mt-2" onClick={loadCompress} disabled={compressLoading}>
            {compressLoading ? <Spinner as="span" animation="border" size="sm" /> : "Refresh"}
          </Button>
        </>
      )}
    </div>
  );
}
export default AppraisalCompress;
