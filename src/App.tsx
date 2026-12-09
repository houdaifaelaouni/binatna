import { Route, Routes, Link } from "react-router-dom";
import Layout, { Page } from "./components/Layout";
import Home from "./pages/Home";
import TripPage from "./pages/TripPage";
import RequestPage from "./pages/RequestPage";
import StaffPage from "./pages/StaffPage";
import Dashboard from "./pages/Dashboard";
import Integrations from "./pages/Integrations";
import PayPage from "./pages/PayPage";
import PaidPage from "./pages/PaidPage";
import GeneratePass from "./pages/GeneratePass";
import PaymentReturn from "./pages/PaymentReturn";
import PassLookup from "./pages/PassLookup";
import PassPage from "./pages/PassPage";
import Scan from "./pages/Scan";
import Verify from "./pages/Verify";
import { DemoCheckout, DemoConfirmation } from "./pages/DemoCheckout";

function NotFound() {
  return <Page narrow><h1 className="text-6xl font-bold uppercase">Andén equivocado</h1><p className="mt-3">Esta página no existe. <Link className="underline" to="/">Ver salidas</Link>.</p></Page>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="trips/:tripId" element={<TripPage />} />
        <Route path="request/:requestId" element={<RequestPage />} />
        <Route path="staff" element={<StaffPage />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="dashboard/integrations" element={<Integrations />} />
        <Route path="pay" element={<PayPage />} />
        <Route path="paid" element={<PaidPage />} />
        <Route path="generate-pass" element={<GeneratePass />} />
        <Route path="payment-return" element={<PaymentReturn />} />
        <Route path="pass" element={<PassLookup />} />
        <Route path="pass/:code" element={<PassPage />} />
        <Route path="scan" element={<Scan />} />
        <Route path="verify/:code" element={<Verify />} />
        <Route path="checkout/:bookingId" element={<DemoCheckout />} />
        <Route path="confirmation/:bookingId" element={<DemoConfirmation />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
