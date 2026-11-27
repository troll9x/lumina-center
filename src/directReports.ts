import type { Operations } from "./types.ts";
import { buildWarehouse } from "./warehouse.ts";
/** A transient, anonymized read model, rebuilt from the SAME operational data.
 * Never persisted as a warehouse and never requires an ETL step. */
export const directAnalysis = (o: Operations) => buildWarehouse(o);
export const transferReference = (invoiceId: string) =>
  "TTV" +
  invoiceId
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-20)
    .toUpperCase();
