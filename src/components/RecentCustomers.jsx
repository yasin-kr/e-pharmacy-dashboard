import { Link } from "react-router-dom";
import { EmptyRow, Person, TablePanel } from "./Table";
import { formatMoney } from "../utils/format";

export default function RecentCustomers({ customers }) {
  const recent = [...customers]
    .sort(
      (a, b) =>
        String(b.registerDate ?? "").localeCompare(
          String(a.registerDate ?? ""),
        ) || (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0),
    )
    .slice(0, 5);
  return (
    <TablePanel title="Recent Customers" className="recent-customers">
      <table aria-label="Recent customers">
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Email</th>
            <th scope="col">Spent</th>
          </tr>
        </thead>
        <tbody>
          {recent.map((customer) => (
            <tr key={customer.id}>
              <td>
                <Link
                  className="customer-link"
                  to={`/customers?q=${encodeURIComponent(customer.name)}`}
                >
                  <Person person={customer} />
                </Link>
              </td>
              <td>
                <span className="cell-ellipsis" title={customer.email}>
                  {customer.email}
                </span>
              </td>
              <td>{formatMoney(customer.spent)}</td>
            </tr>
          ))}
          {!recent.length && <EmptyRow columns={3} />}
        </tbody>
      </table>
    </TablePanel>
  );
}
