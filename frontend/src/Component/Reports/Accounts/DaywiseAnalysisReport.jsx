import React from "react";
import PeriodAnalysisBase from "./PeriodAnalysisBase.jsx";

export default function DaywiseAnalysisReport(props) {
  return (
    <PeriodAnalysisBase
      {...props}
      legendText="Daywise Analysis"
      endpoint="daywise-analysis"
      csvFilename="DaywiseAnalysisReport.csv"
      periodColumnHeader="Date"
    />
  );
}
