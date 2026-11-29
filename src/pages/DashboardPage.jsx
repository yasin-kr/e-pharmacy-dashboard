import { useData } from "../context/DataContext";
import Statistics from "../components/Statistics";
import RecentCustomers from "../components/RecentCustomers";
import IncomeExpenses from "../components/IncomeExpenses";

export default function DashboardPage() {
  const { products, suppliers, customers, transactions } = useData();
  return (
    <>
      <Statistics
        products={products}
        suppliers={suppliers}
        customers={customers}
      />
      <div className="dashboard-grid">
        <RecentCustomers customers={customers} />
        <IncomeExpenses transactions={transactions} />
      </div>
    </>
  );
}
