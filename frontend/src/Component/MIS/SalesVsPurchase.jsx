import React from "react";
import ComparisonReportBase from "./ComparisonReportBase.jsx";

export default function SalesVsPurchase(props) {
  return (
    <ComparisonReportBase
      mode="sales_vs_purchase"
      bannerText="Display Rate Should be View only 24 month details"
      {...props}
    />
  );
}
