import { useData } from "../context/DataContext";
import Statistics from "../components/Statistics";
import RecentCustomers from "../components/RecentCustomers";
import IncomeExpenses from "../components/IncomeExpenses";
import PeriodStatistics from "../components/PeriodStatistics";
import { last30Days } from "../utils/statistics";

export default function DashboardPage() {
  const data = useData();
  const { products, suppliers, customers, transactions } = data;
  return (
    <>
      <Statistics
        products={products}
        suppliers={suppliers}
        customers={customers}
      />
      <PeriodStatistics summary={data.last30Days || last30Days(data)} />
      <div className="dashboard-grid">
        <RecentCustomers customers={customers} />
        <IncomeExpenses transactions={transactions} />
      </div>
    </>
  );
}
