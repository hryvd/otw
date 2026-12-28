import OtwHomePage from "@/components/OtwHomePage";
import { getPayMongoMode } from "@/lib/paymongo";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const paymongoMode = getPayMongoMode();
  return <OtwHomePage paymongoMode={paymongoMode} />;
}
