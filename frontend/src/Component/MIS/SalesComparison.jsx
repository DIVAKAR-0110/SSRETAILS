import React from "react";
import ComparisonReportBase from "./ComparisonReportBase.jsx";

export default function SalesComparison(props) {
  return (
    <ComparisonReportBase
      mode="sales_comparison"
      disableDisplayDates={true}
      {...props}
    />
  );
}
