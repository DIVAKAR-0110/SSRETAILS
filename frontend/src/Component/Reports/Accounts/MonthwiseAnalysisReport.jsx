import React from "react";
import PeriodAnalysisBase from "./PeriodAnalysisBase.jsx";

export default function MonthwiseAnalysisReport({ onSwitchTab, ...props }) {
  return (
    <PeriodAnalysisBase
      {...props}
      legendText="FILTERING DETAILS"
      endpoint="monthwise-analysis"
      csvFilename="MonthwiseAnalysisReport.csv"
      periodColumnHeader="Month"
      showDrillHint={true}
      onDrillToDaywise={() => onSwitchTab && onSwitchTab("Daywise Analysis")}
    />
  );
}
