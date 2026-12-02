import type { Case, AppView, SiteContent } from "../types";
import { HeroSection }    from "../components/sections/HeroSection";
import { MapSection }     from "../components/sections/MapSection";
import { lazy, Suspense } from "react";
// Chart.js cukup besar dan bagian ini ada di bawah layar: dimuat terpisah.
const StatsSection = lazy(() => import("../components/sections/StatsSection").then((m) => ({ default: m.StatsSection })));
import { ServicesSection }from "../components/sections/ServicesSection";
import { EduSection }     from "../components/sections/EduSection";
import { ContactSection } from "../components/sections/ContactSection";
import { Footer }         from "../components/layout/Footer";
import { OnView }         from "../components/ui/OnView";

interface Props {
  cases: Case[];
  content: SiteContent;
  onNav: (v: AppView) => void;
}

export function PublicView({ cases, content, onNav }: Props) {
  return (
    <main>
      <HeroSection cases={cases} content={content.hero} onViewMap={() => { document.getElementById("peta")?.scrollIntoView({ behavior:"smooth" }); }} />
      <MapSection cases={cases} desc={content.mapDesc} />
      {/* Statistik (Chart.js) baru diunduh saat pengunjung mendekati bagian ini. */}
      <OnView id="statistik" minHeight={520}>
        <Suspense fallback={<div style={{ minHeight: 520 }} />}>
          <StatsSection cases={cases} desc={content.statsDesc} />
        </Suspense>
      </OnView>
      <ServicesSection items={content.services} desc={content.servicesDesc} />
      <EduSection articles={content.articles} desc={content.eduDesc} />
      <ContactSection hours={content.hours} contact={content.contact} desc={content.contactDesc} />
      <Footer about={content.footerAbout} contact={content.contact} />
    </main>
  );
}
