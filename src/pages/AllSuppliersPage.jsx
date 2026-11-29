import { useTranslation } from "../i18n/useTranslation";
import { useState } from "react";
import { useData } from "../context/DataContext";
import Icon from "../components/Icon";
import { SupplierForm } from "../components/RecordForms";
import {
  EmptyRow,
  FilterBar,
  Notice,
  Pagination,
  Status,
  TablePanel,
  useTableData,
} from "../components/Table";
import { useFormat } from "../utils/format";

export default function AllSuppliersPage() {
  const { t } = useTranslation();
  const { formatDate, formatMoney } = useFormat();
  const { suppliers, addSupplier, updateSupplier } = useData();
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState("");
  const table = useTableData(suppliers);
  async function save(values) {
    if (editing.id) await updateSupplier(editing.id, values);
    else await addSupplier(values);
    setNotice(editing.id ? "Supplier updated." : "Supplier added.");
    if (
      !editing.id ||
      !values.name.toLocaleLowerCase().includes(table.query.toLocaleLowerCase())
    )
      table.reset();
  }
  return (
    <>
      <FilterBar table={table}>
        <button
          type="button"
          className="button button-outline add-supplier"
          onClick={() => setEditing({})}
        >
          {t("Add a new supplier")}
        </button>
      </FilterBar>
      <TablePanel title={t("All suppliers")}>
        <table className="suppliers-table" aria-label={t("All suppliers")}>
          <thead>
            <tr>
              {[
                "Suppliers Info",
                "Address",
                "Company",
                "Delivery date",
                "Amount",
                "Status",
                "Action",
              ].map((label) => (
                <th scope="col" key={label}>
                  {t(label)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((supplier) => (
              <tr key={supplier.id}>
                {[supplier.name, supplier.address, supplier.company].map(
                  (value, index) => (
                    <td key={index}>
                      <span className="cell-ellipsis" title={value}>
                        {value}
                      </span>
                    </td>
                  ),
                )}
                <td>{formatDate(supplier.deliveryDate)}</td>
                <td>{formatMoney(supplier.amount)}</td>
                <td>
                  <Status value={supplier.status} />
                </td>
                <td>
                  <button
                    type="button"
                    className="edit-button"
                    aria-label={t("Edit {name}", { name: supplier.name })}
                    onClick={() => setEditing(supplier)}
                  >
                    <Icon name="edit" />
                    {t("Edit")}
                  </button>
                </td>
              </tr>
            ))}
            {!table.rows.length && <EmptyRow columns={7} query={table.query} />}
          </tbody>
        </table>
      </TablePanel>
      <Pagination table={table} />
      {editing && (
        <SupplierForm
          record={editing.id ? editing : undefined}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
      <Notice message={notice} onClose={() => setNotice("")} />
    </>
  );
}
