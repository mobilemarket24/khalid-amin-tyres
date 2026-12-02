import type { SupabaseClient } from "@supabase/supabase-js";

const branchIds = ["sharjah", "dubai"] as const;
const stockFields = ["availability_status", "quantity", "note"] as const;
type Branch = typeof branchIds[number];
interface StockRow {
  branch_id: Branch;
  availability_status: string | null;
  quantity: number | null;
  note: string | null;
}
const emptyStock = { availability_status: "unknown", quantity: null, note: null };

export function readInventoryForm(value: (id: string) => string): StockRow[] {
  return branchIds.map((branch_id) => {
    const raw = value(branch_id + "Qty").trim();
    const quantity = raw === "" ? null : Number(raw);
    if (quantity !== null && (!Number.isSafeInteger(quantity) || quantity < 0)) {
      throw new Error(`Enter a non-negative whole quantity for ${branch_id}, or leave it blank.`);
    }
    return { branch_id, quantity, availability_status: value(branch_id + "Availability"), note: value(branch_id + "Note") || null };
  });
}

export function requireLoadedInventory(rows: unknown): asserts rows is StockRow[] {
  if (!Array.isArray(rows) || rows.some(row => !row || !("branch_id" in row) || stockFields.some(key => !(key in row)))) {
    throw new Error("Branch inventory did not load completely. Reload the product before saving.");
  }
}

export async function saveInventory(
  db: SupabaseClient, productId: string, original: StockRow[], entries: StockRow[], newProduct = false
) {
  requireLoadedInventory(original);
  for (const entry of entries) {
    const saved = original.find(row => row.branch_id === entry.branch_id);
    // Compare to what the form showed. Existing NULL statuses and blank notes
    // are left alone unless the user actually changed those controls.
    const shown = saved ? {
      availability_status: saved.availability_status ?? "unknown",
      quantity: saved.quantity,
      note: saved.note || null,
    } : emptyStock;
    const changed = stockFields.filter(key => entry[key] !== shown[key]);
    if (!changed.length && (saved || !newProduct)) continue;

    const table = db.from("product_branch_availability");
    if (!saved) {
      const { error } = await table.insert({ product_id: productId, ...entry });
      if (error?.code === "23505") throw new Error(`Inventory for ${entry.branch_id} already exists. Reopen the product to review it.`);
      if (error) throw new Error(error.message);
      original.push({ ...entry });
      continue;
    }

    const patch = Object.fromEntries(changed.map(key => [key, entry[key]]));
    let query = table.update(patch).eq("product_id", productId).eq("branch_id", entry.branch_id);
    for (const key of changed) {
      const before = saved[key];
      query = before === null ? query.is(key, null) : query.eq(key, before);
    }
    const { data, error } = await query.select("branch_id").maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error(`Inventory for ${entry.branch_id} changed since this page opened. Reload the product and review the latest values.`);
    Object.assign(saved, patch);
  }
}
