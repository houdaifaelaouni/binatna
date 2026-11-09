import { Navigate, useSearchParams } from "react-router-dom";

export default function PaymentReturn() {
  const [params] = useSearchParams();
  const sid = params.get("session_id");
  return <Navigate replace to={sid ? `/generate-pass?session_id=${encodeURIComponent(sid)}` : "/generate-pass"} />;
}
