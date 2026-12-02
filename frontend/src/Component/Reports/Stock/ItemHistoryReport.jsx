import React, { useState, useEffect } from "react";
import "./ItemHistoryReport.css";

const API_BASE = "http://127.0.0.1:8000/api";

export default function ItemHistoryReport({ adminId, onClose, onExit }) {
  const [toDate, setToDate] = useState("2025-08-02");
  const [locationCode, setLocationCode] = useState(1);
  const [itemCode, setItemCode] = useState("");

  // Checkboxes
  const [purchase, setPurchase] = useState(false);
  const [purchaseReturn, setPurchaseReturn] = useState(false);
  const [sales, setSales] = useState(false);
  const [salesReturn, setSalesReturn] = useState(false);
  const [stockInward, setStockInward] = useState(false);
  const [stockOutward, setStockOutward] = useState(false);
  const [salesInvoice, setSalesInvoice] = useState(false);
  const [salesInvoiceReturn, setSalesInvoiceReturn] = useState(false);
  const [salesApproval, setSalesApproval] = useState(false);
  const [salesApprovalReturn, setSalesApprovalReturn] = useState(false);
  const [san, setSan] = useState(false);
  const [festivalDiscount, setFestivalDiscount] = useState(false);

  const [locations, setLocations] = useState([{ LocationCode: 1, LocationName: "KOLLEGAL" }]);
  const [info, setInfo] = useState({});
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`${API_BASE}/stock/item-history/lookups/`)
      .then((r) => r.json())
      .then((data) => {
        if (data.locations) setLocations(data.locations);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = () => {
    if (!itemCode.trim()) {
      alert("Please enter an Item Code / Barcode");
      return;
    }
    setLoading(true);
    fetch(`${API_BASE}/stock/item-history/filter/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        to_date: toDate,
        location_code: locationCode,
        item_code: itemCode.trim(),
        purchase,
        purchase_return: purchaseReturn,
        sales,
        sales_return: salesReturn,
        stock_inward: stockInward,
        stock_outward: stockOutward,
        sales_invoice: salesInvoice,
        sales_invoice_return: salesInvoiceReturn,
        sales_approval: salesApproval,
        sales_approval_return: salesApprovalReturn,
        san,
        festival_discount: festivalDiscount,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        setLoading(false);
        if (data.error) alert(data.error);
        else {
          setInfo(data.info || {});
          setTransactions(data.transactions || []);
        }
      })
      .catch((err) => {
        setLoading(false);
        alert(err.message);
      });
  };

  const handleClose = () => {
    if (onClose) onClose();
    else if (onExit) onExit();
  };

  return (
    <div className="item-hist-container">
      <div className="item-hist-panel">
        <div className="item-hist-header">ITEM HISTORY</div>

        <div className="item-hist-top">
          <div className="item-hist-top-left">
            <div className="item-hist-field">
              <span className="item-hist-label">To Date</span>
              <input
                type="date"
                className="item-hist-input"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>

            <div className="item-hist-field">
              <span className="item-hist-label">Location</span>
              <select
                className="item-hist-select"
                value={locationCode}
                onChange={(e) => setLocationCode(Number(e.target.value))}
              >
                {locations.map((l) => (
                  <option key={l.LocationCode} value={l.LocationCode}>
                    {l.LocationName}
                  </option>
                ))}
              </select>
            </div>

            <div className="item-hist-field">
              <span className="item-hist-label">Item Code</span>
              <input
                type="text"
                className="item-hist-input"
                value={itemCode}
                onChange={(e) => setItemCode(e.target.value)}
                placeholder="Barcode / Code"
              />
              <button
                className="item-hist-btn item-hist-btn-view"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? "..." : "Submit"}
              </button>
            </div>
          </div>

          <div className="item-hist-checkbox-grid">
            <label>
              <input type="checkbox" checked={purchase} onChange={(e) => setPurchase(e.target.checked)} />
              Purchase
            </label>
            <label>
              <input type="checkbox" checked={purchaseReturn} onChange={(e) => setPurchaseReturn(e.target.checked)} />
              Purchase Return
            </label>
            <label>
              <input type="checkbox" checked={sales} onChange={(e) => setSales(e.target.checked)} />
              Sales
            </label>
            <label>
              <input type="checkbox" checked={salesReturn} onChange={(e) => setSalesReturn(e.target.checked)} />
              Sales Return
            </label>

            <label>
              <input type="checkbox" checked={stockInward} onChange={(e) => setStockInward(e.target.checked)} />
              Stock Inward
            </label>
            <label>
              <input type="checkbox" checked={stockOutward} onChange={(e) => setStockOutward(e.target.checked)} />
              Stock Outward
            </label>
            <label>
              <input type="checkbox" checked={salesInvoice} onChange={(e) => setSalesInvoice(e.target.checked)} />
              Sales Invoice
            </label>
            <label>
              <input type="checkbox" checked={salesInvoiceReturn} onChange={(e) => setSalesInvoiceReturn(e.target.checked)} />
              SalesInvoice Return
            </label>

            <label>
              <input type="checkbox" checked={salesApproval} onChange={(e) => setSalesApproval(e.target.checked)} />
              Sales Approval
            </label>
            <label>
              <input type="checkbox" checked={salesApprovalReturn} onChange={(e) => setSalesApprovalReturn(e.target.checked)} />
              SalesApproval Return
            </label>
            <label>
              <input type="checkbox" checked={san} onChange={(e) => setSan(e.target.checked)} />
              Stock Adjustment Note
            </label>
            <label>
              <input type="checkbox" checked={festivalDiscount} onChange={(e) => setFestivalDiscount(e.target.checked)} />
              Festival Discount
            </label>
          </div>
        </div>

        <div className="item-info-section">
          <div className="item-info-title">ITEM INFOMRATION</div>

          <div className="item-info-grid">
            {/* Column 1 */}
            <div className="item-info-col">
              <div className="item-info-row">
                <span>Company</span>
                <input type="text" readOnly value={info.Company || ""} />
              </div>
              <div className="item-info-row">
                <span>Supplier</span>
                <input type="text" readOnly value={info.Supplier || ""} />
              </div>
              <div className="item-info-row">
                <span>Supplier City</span>
                <input type="text" readOnly value={info.SupplierCity || ""} />
              </div>
              <div className="item-info-row">
                <span>Section Group</span>
                <input type="text" readOnly value={info.SectionGroup || ""} />
              </div>
              <div className="item-info-row">
                <span>Section</span>
                <input type="text" readOnly value={info.Section || ""} />
              </div>
              <div className="item-info-row">
                <span>Product</span>
                <input type="text" readOnly value={info.Product || ""} />
              </div>
              <div className="item-info-row">
                <span>Item</span>
                <input type="text" readOnly value={info.Item || ""} />
              </div>
              <div className="item-info-row">
                <span>Brand</span>
                <input type="text" readOnly value={info.Brand || ""} />
              </div>
              <div className="item-info-row">
                <span>Type</span>
                <input type="text" readOnly value={info.Type || ""} />
              </div>
              <div className="item-info-row">
                <span>Design No</span>
                <input type="text" readOnly value={info.DesignNo || ""} />
              </div>
            </div>

            {/* Column 2 */}
            <div className="item-info-col">
              <div className="item-info-row">
                <span>Style</span>
                <input type="text" readOnly value={info.Style || ""} />
              </div>
              <div className="item-info-row">
                <span>Pattern</span>
                <input type="text" readOnly value={info.Pattern || ""} />
              </div>
              <div className="item-info-row">
                <span>Color</span>
                <input type="text" readOnly value={info.Color || ""} />
              </div>
              <div className="item-info-row">
                <span>Hsn Code</span>
                <input type="text" readOnly value={info.HsnCode || ""} />
              </div>
              <div className="item-info-row">
                <span>Floor</span>
                <input type="text" readOnly value={info.Floor || ""} />
              </div>
              <div className="item-info-row">
                <span>Size Order</span>
                <input type="text" readOnly value={info.SizeOrder || ""} />
              </div>
              <div className="item-info-row">
                <span>Pur Tax 1 %</span>
                <input type="text" readOnly value={info.PurTax1Per || ""} />
              </div>
              <div className="item-info-row">
                <span>Pur Tax 2 %</span>
                <input type="text" readOnly value={info.PurTax2Per || ""} />
              </div>
              <div className="item-info-row">
                <span>Pur Tax 3 %</span>
                <input type="text" readOnly value={info.PurTax3Per || ""} />
              </div>
              <div className="item-info-row">
                <span>AgentName</span>
                <input type="text" readOnly value={info.AgentName || ""} />
              </div>
            </div>

            {/* Column 3 */}
            <div className="item-info-col">
              <div className="item-info-row">
                <span>Invoice No.</span>
                <input type="text" readOnly value={info.InvoiceNo || ""} />
              </div>
              <div className="item-info-row">
                <span>Invoice Date</span>
                <input type="text" readOnly value={info.InvoiceDate || ""} />
              </div>
              <div className="item-info-row">
                <span>Supplier Rate</span>
                <input type="text" readOnly value={info.SupplierRate || ""} />
              </div>
              <div className="item-info-row">
                <span>Pur Dis %</span>
                <input type="text" readOnly value={info.PurDisPer || ""} />
              </div>
              <div className="item-info-row">
                <span>CP After P.Dis</span>
                <input type="text" readOnly value={info.CPAfterPDis || ""} />
              </div>
              <div className="item-info-row">
                <span>CD %</span>
                <input type="text" readOnly value={info.CDPer || ""} />
              </div>
              <div className="item-info-row">
                <span>CP After CD%</span>
                <input type="text" readOnly value={info.CPAfterCD || ""} />
              </div>
              <div className="item-info-row">
                <span>CP After Tax</span>
                <input type="text" readOnly value={info.CPAfterTax || ""} />
              </div>
              <div className="item-info-row">
                <span>Net. Pur Rate</span>
                <input type="text" readOnly value={info.NetPurRate || ""} />
              </div>
            </div>

            {/* Column 4 */}
            <div className="item-info-col">
              <div className="item-info-row">
                <span>Entry No</span>
                <input type="text" readOnly value={info.EntryNo || ""} />
              </div>
              <div className="item-info-row">
                <span>Entry Date</span>
                <input type="text" readOnly value={info.EntryDate || ""} />
              </div>
              <div className="item-info-row">
                <span>Sales Rate</span>
                <input type="text" readOnly value={info.SalesRate || ""} />
              </div>
              <div className="item-info-row">
                <span>Festival Rate</span>
                <input type="text" readOnly value={info.FestivalRate || ""} />
              </div>
              <div className="item-info-row">
                <span>SAN. Add Qty</span>
                <input type="text" readOnly value={info.SANAddQty || ""} />
              </div>
              <div className="item-info-row">
                <span>SAN. Less Qty</span>
                <input type="text" readOnly value={info.SANLessQty || ""} />
              </div>
              <div className="item-info-row">
                <span>Sales Tax 1 %</span>
                <input type="text" readOnly value={info.SalesTax1Per || ""} />
              </div>
              <div className="item-info-row">
                <span>Sales Tax 2 %</span>
                <input type="text" readOnly value={info.SalesTax2Per || ""} />
              </div>
              <div className="item-info-row">
                <span>Sales Tax 3 %</span>
                <input type="text" readOnly value={info.SalesTax3Per || ""} />
              </div>
            </div>

            {/* Column 5 */}
            <div className="item-info-col">
              <div className="item-info-row">
                <span>Pur.Qty</span>
                <input type="text" readOnly value={info.PurQty || ""} />
              </div>
              <div className="item-info-row">
                <span>PurRet Qty</span>
                <input type="text" readOnly value={info.PurRetQty || ""} />
              </div>
              <div className="item-info-row">
                <span>Sales Qty</span>
                <input type="text" readOnly value={info.SalesQty || ""} />
              </div>
              <div className="item-info-row">
                <span>Fes.Disc. %</span>
                <input type="text" readOnly value={info.FesDiscPer || ""} />
              </div>
              <div className="item-info-row">
                <span>Invoice Qty</span>
                <input type="text" readOnly value={info.InvoiceQty || ""} />
              </div>
              <div className="item-info-row">
                <span>Approval</span>
                <input type="text" readOnly value={info.Approval || ""} />
              </div>
              <div className="item-info-row">
                <span>Excess Qty</span>
                <input type="text" readOnly value={info.ExcessQty || ""} />
              </div>
              <div className="item-info-row">
                <span>Shortage Qty</span>
                <input type="text" readOnly value={info.ShortageQty || ""} />
              </div>
              <div className="item-info-row">
                <span>Stock Qty</span>
                <input type="text" readOnly value={info.StockQty || ""} />
              </div>
            </div>
          </div>

          {transactions.length > 0 && (
            <div style={{ marginTop: "12px" }}>
              <div style={{ fontWeight: "bold", marginBottom: "4px" }}>Transaction History Ledger</div>
              <table className="item-hist-trans-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Doc No</th>
                    <th>Date</th>
                    <th style={{ textAlign: "right" }}>Qty</th>
                    <th style={{ textAlign: "right" }}>Rate</th>
                    <th style={{ textAlign: "right" }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t, idx) => (
                    <tr key={idx}>
                      <td>{t.TransType}</td>
                      <td>{t.DocNo}</td>
                      <td>{t.DocDate}</td>
                      <td style={{ textAlign: "right" }}>{Number(t.Qty || 0).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{Number(t.Rate || 0).toFixed(2)}</td>
                      <td style={{ textAlign: "right" }}>{Number(t.Amount || 0).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="item-hist-btn-group">
            <button className="item-hist-btn item-hist-btn-view" onClick={handleSubmit}>
              View
            </button>
            <button className="item-hist-btn item-hist-btn-print" onClick={() => window.print()}>
              Print
            </button>
            <button className="item-hist-btn item-hist-btn-close" onClick={handleClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
