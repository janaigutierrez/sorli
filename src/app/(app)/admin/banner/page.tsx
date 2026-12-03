import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { BannerEditor } from "@/features/banner/components/banner-editor";
import { getBanner } from "@/features/banner/queries";
import { requireAdmin } from "@/lib/auth";

export const metadata = { title: "Banner" };

export default async function BannerAdminPage() {
  const me = await requireAdmin();
  const banner = await getBanner();
  if (!banner) return <p>No s&apos;ha trobat la configuració del banner.</p>;

  return (
    <Card>
      <CardHeader title="📢 Banner de la cantonada" />
      <CardBody>
        <BannerEditor banner={banner} userId={me.id} />
      </CardBody>
    </Card>
  );
}
