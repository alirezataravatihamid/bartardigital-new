import AdminDashboard from "./admin-dashboard-page";
import SellerDashboard from "./seller-dashboard-page";

export default function HomePage() {
  return process.env.NEXT_PUBLIC_PANEL_MODE === "seller" ? <SellerDashboard /> : <AdminDashboard />;
}
