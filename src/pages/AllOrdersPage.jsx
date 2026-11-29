import { useData } from "../context/DataContext";
import {
  EmptyRow,
  FilterBar,
  Pagination,
  Person,
  Status,
  TablePanel,
  useTableData,
} from "../components/Table";
import { formatDate, formatMoney } from "../utils/format";

function OrderProducts({ products }) {
  if (!Array.isArray(products)) return products ?? "—";
  if (!products.length) return "—";

  return (
    <ul aria-label="Ordered products" className="order-products">
      {products.map((product, index) => (
        <li key={index}>
          {typeof product === "string"
            ? product
            : product?.name || product?.productId || "Unnamed product"}
          {typeof product === "object" && product?.quantity != null
            ? ` × ${product.quantity}`
            : ""}
        </li>
      ))}
    </ul>
  );
}

export default function AllOrdersPage() {
  const { orders } = useData();
  const table = useTableData(orders);
  return (
    <>
      <FilterBar table={table} />
      <TablePanel title="All orders">
        <table className="orders-table" aria-label="All orders">
          <thead>
            <tr>
              {[
                "User Info",
                "Address",
                "Products",
                "Order date",
                "Price",
                "Status",
              ].map((label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((order) => (
              <tr key={order.id}>
                <td>
                  <Person person={order} />
                </td>
                <td>
                  <span className="cell-ellipsis" title={order.address}>
                    {order.address}
                  </span>
                </td>
                <td>
                  <OrderProducts products={order.products} />
                </td>
                <td>{formatDate(order.date)}</td>
                <td>{formatMoney(order.price)}</td>
                <td>
                  <Status value={order.status} />
                </td>
              </tr>
            ))}
            {!table.rows.length && <EmptyRow columns={6} query={table.query} />}
          </tbody>
        </table>
      </TablePanel>
      <Pagination table={table} />
    </>
  );
}
