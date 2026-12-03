import React from "react";
import { PurchaseEntryNoGrid } from "./PurchaseEntryNo";

/**
 * Setup -> Purchase -> Purchase Group Entry No screen.
 */
export default function PurchaseGroupEntryNo(props) {
  return (
    <PurchaseEntryNoGrid
      endpoint="purchase-group-entry-no"
      title="PURCHASE GROUP ENTRYNO PREFIX DETAILS"
      {...props}
    />
  );
}
