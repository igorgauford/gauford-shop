import ShopHeader from "@/components/shop/ShopHeader";
import SiteFooter from "@/components/shop/SiteFooter";

export default function InstitutionalPage({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#0b1f3a] text-white">
      <ShopHeader />
      <main className="mx-auto max-w-4xl px-4 pb-16">
        <h1 className="mt-4 text-3xl font-bold">{title}</h1>
        <div className="mt-6 space-y-4 rounded-xl bg-slate-900/70 p-6 text-sm leading-relaxed text-slate-200 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-white [&_h2:first-child]:mt-0 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
