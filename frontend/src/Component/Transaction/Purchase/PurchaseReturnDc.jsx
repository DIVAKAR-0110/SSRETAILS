// frontend/src/Component/Transaction/Purchase/PurchaseReturnDc.jsx
import React from "react";
import PurchaseReturn from "./PurchaseReturn";

export default function PurchaseReturnDc(props) {
  return <PurchaseReturn {...props} isDC={true} />;
}
