import React from "react";
import DaysReportBase from "./DaysReportBase.jsx";

export default function SalesLiquidationReport(props) {
  return <DaysReportBase mode="liquidation" title="SALES LIQUIDATION REPORT" {...props} />;
}
