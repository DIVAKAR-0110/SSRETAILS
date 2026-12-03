import React from "react";
import BarcodePrintSetup from "./BarcodePrintSetup";

/**
 * Setup -> Purchase -> Barcode Print Old screen backed by SPBARCODEPRINTSETUPMASOLD / DETOLD.
 */
export default function BarcodePrintOldSetup(props) {
  return <BarcodePrintSetup apiSubPath="barcode-print-old" isOld={true} {...props} />;
}
