import React from "react";
import PeriodAnalysisBase from "./PeriodAnalysisBase.jsx";

export default function YearwiseAnalysisReport({ onSwitchTab, ...props }) {
  return (
    <PeriodAnalysisBase
      {...props}
      legendText="FILTERING DETAILS"
      endpoint="yearwise-analysis"
      csvFilename="YearwiseAnalysisReport.csv"
      periodColumnHeader="Financial Year"
      defaultFromDate="2025-04-01"
      defaultToDate="2026-03-31"
      exportFirst={true}
      showDrillHint={true}
      onDrillToDaywise={() => onSwitchTab && onSwitchTab("Daywise Analysis")}
    />
  );
}
