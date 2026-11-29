import { Link } from "react-router-dom";
import Icon from "./Icon";

export default function Statistics({ products, suppliers, customers }) {
  const statistics = [
    {
      title: "All products",
      total: products.length,
      icon: "coins",
      to: "/products",
    },
    {
      title: "All suppliers",
      total: suppliers.length,
      icon: "users",
      to: "/suppliers",
    },
    {
      title: "All customers",
      total: customers.length,
      icon: "users",
      to: "/customers",
    },
  ];
  return (
    <section className="statistics" aria-label="Pharmacy statistics">
      {statistics.map((stat) => (
        <Link className="stat-card" to={stat.to} key={stat.title}>
          <span className="stat-label">
            <Icon name={stat.icon} />
            {stat.title}
          </span>
          <strong>{stat.total.toLocaleString("en-US")}</strong>
        </Link>
      ))}
    </section>
  );
}
