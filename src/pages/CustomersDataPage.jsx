import { useTranslation } from "../i18n/useTranslation";
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { loadCustomerDetails } from "../data/store";
import IncomeExpenses from "../components/IncomeExpenses";
import { useData } from "../context/DataContext";
import Icon from "../components/Icon";
import Modal from "../components/Modal";
import { CustomerForm } from "../components/RecordForms";
import {
  EmptyRow,
  FilterBar,
  Notice,
  Pagination,
  Person,
  Status,
  TablePanel,
  useTableData,
} from "../components/Table";
import { useFormat } from "../utils/format";

export default function CustomersDataPage() {
  const { t, errorText } = useTranslation();
  const { user } = useAuth();
  const { formatDate, formatMoney } = useFormat();
  const { customers, updateCustomer } = useData();
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const table = useTableData(customers);
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setDetail(null);
    setDetailError("");
    if (selected)
      loadCustomerDetails(user.uid, selected.id).then(
        (result) => {
          if (active) setDetail(result);
        },
        (error) => {
          if (active) setDetailError(error);
        },
      );
    return () => {
      active = false;
    };
  }, [selected, user?.uid, retry]);
  const customerOrders = detail?.orders || [];
  async function save(values) {
    await updateCustomer(editing.id, values);
    setNotice("Customer updated.");
    if (
      !values.name.toLocaleLowerCase().includes(table.query.toLocaleLowerCase())
    )
      table.reset();
  }
  return (
    <>
      <FilterBar table={table} />
      <TablePanel title={t("Customers Data")}>
        <table className="customers-table" aria-label={t("Customers Data")}>
          <thead>
            <tr>
              {[
                "User Info",
                "Email",
                "Address",
                "Phone",
                "Register date",
                "Action",
              ].map((label) => (
                <th scope="col" key={label}>
                  {t(label)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((customer) => (
              <tr key={customer.id}>
                <td>
                  <Person
                    person={customer}
                    onClick={() => setSelected(customer)}
                  />
                </td>
                <td>
                  <span className="cell-ellipsis" title={customer.email}>
                    {customer.email}
                  </span>
                </td>
                <td>
                  <span className="cell-ellipsis" title={customer.address}>
                    {customer.address}
                  </span>
                </td>
                <td>
                  <a className="phone-link" href={`tel:${customer.phone}`}>
                    {customer.phone}
                  </a>
                </td>
                <td>{formatDate(customer.registerDate, true)}</td>
                <td>
                  <button
                    type="button"
                    className="action-button"
                    aria-label={t("Edit {name}", { name: customer.name })}
                    onClick={() => setEditing(customer)}
                  >
                    <Icon name="edit" />
                  </button>
                </td>
              </tr>
            ))}
            {!table.rows.length && <EmptyRow columns={6} query={table.query} />}
          </tbody>
        </table>
      </TablePanel>
      <Pagination table={table} />
      {editing && (
        <CustomerForm
          record={editing}
          onSubmit={save}
          onClose={() => setEditing(null)}
        />
      )}
      {selected && (
        <Modal title={t("Customer details")} onClose={() => setSelected(null)}>
          {detailError ? (
            <div role="alert">
              <p>{errorText(detailError)}</p>
              <button
                className="button button-secondary"
                onClick={() => setRetry((value) => value + 1)}
              >
                {t("Try again")}
              </button>
            </div>
          ) : !detail ? (
            <p role="status">{t("Loading…")}</p>
          ) : (
            <>
              <div className="customer-details">
                <Person person={selected} />
                <dl>
                  <div>
                    <dt>{t("Email")}</dt>
                    <dd>{selected.email}</dd>
                  </div>
                  <div>
                    <dt>{t("Address")}</dt>
                    <dd>{selected.address}</dd>
                  </div>
                  <div>
                    <dt>{t("Phone")}</dt>
                    <dd>{selected.phone}</dd>
                  </div>
                  <div>
                    <dt>{t("Registered")}</dt>
                    <dd>{formatDate(selected.registerDate, true)}</dd>
                  </div>
                  <div>
                    <dt>{t("Total spent")}</dt>
                    <dd>{formatMoney(selected.spent)}</dd>
                  </div>
                </dl>
                <h3>{t("Order history")}</h3>
                {customerOrders.length ? (
                  <ul className="customer-history">
                    {customerOrders.map((order) => (
                      <li key={order.id}>
                        <span>{formatDate(order.date, true)}</span>
                        <Status value={order.status} />
                        <strong>{formatMoney(order.price)}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>{t("No orders recorded.")}</p>
                )}
              </div>
              <IncomeExpenses transactions={detail.transactions} />
            </>
          )}
        </Modal>
      )}
      <Notice message={notice} onClose={() => setNotice("")} />
    </>
  );
}
