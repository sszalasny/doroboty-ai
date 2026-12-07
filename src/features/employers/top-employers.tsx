import { ArrowUpRight, MapPin } from "lucide-react";
import { Link } from "react-router";
import { OfferCarousel } from "@/components/ui/offer-carousel";
import { buttonVariants } from "@/components/ui/button";
import { CompanyLogo } from "@/features/jobs/company-logo";
import type { Company, JobWithCompany } from "@/features/jobs/types";
import { cn } from "@/lib/utils";

// Editorial presentation metadata for the existing synthetic companies; not stored scenario data.
const profiles = [
  {
    slug: "brightlabs",
    industry: "Finance",
    photo: "/employers/brightlabs.jpg",
    photoAlt: "Nowoczesne biuro ze szklanymi salami spotkań",
    logo: "/company-logos/brightlabs.svg",
  },
  {
    slug: "northstar-health",
    industry: "Healthtech",
    photo: "/employers/northstar-health.jpg",
    photoAlt: "Jasna recepcja placówki medycznej",
    logo: "/company-logos/northstar-health.svg",
  },
  {
    slug: "pixel-forge",
    industry: "Gaming",
    photo: "/employers/pixel-forge.jpg",
    photoAlt: "Gracz przy komputerze podczas wydarzenia e-sportowego",
    logo: "/company-logos/pixel-forge.svg",
  },
  {
    slug: "plain-sight",
    industry: "Design",
    photo: "/employers/plain-sight.jpg",
    photoAlt: "Jasne studio z kolorowymi fotelami i designerskimi lampami",
    logo: "/company-logos/plain-sight.svg",
  },
] as const;

function vacancyLabel(count: number) {
  if (count === 1) return "1 otwarta rola";
  const last = count % 10;
  const lastTwo = count % 100;
  return `${count} ${last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? "otwarte role" : "otwartych ról"}`;
}

export function TopEmployers({
  companies,
  jobs,
}: {
  companies: Company[];
  jobs: JobWithCompany[];
}) {
  const employers = profiles.flatMap((profile) => {
    const company = companies.find((item) => item.slug === profile.slug);
    if (!company) return [];
    const count = jobs.filter((job) => job.companyId === company.id).length;
    return count ? [{ company, profile, count }] : [];
  });
  if (!employers.length) return null;

  return (
    <div className="pp-container top-employers">
      <OfferCarousel
        title="Top Pracodawcy"
        description="Poznaj firmy, w których AI jest częścią codziennej pracy."
      >
        {employers.map(({ company, profile, count }) => (
          <article className="employer-card" key={company.id} aria-label={company.name}>
            <div className="employer-card-photo">
              <img
                src={`${import.meta.env.BASE_URL}${profile.photo.replace(/^\//, "")}`}
                alt={profile.photoAlt}
                width={840}
                height={480}
                loading="lazy"
              />
              <span className="employer-card-vacancies">{vacancyLabel(count)}</span>
            </div>
            <div className="employer-card-body">
              <CompanyLogo company={{ ...company, logoUrl: company.logoUrl || profile.logo }} />
              <h3>{company.name}</h3>
              <p className="employer-card-summary">{company.summary}</p>
              <p className="employer-card-location">
                <MapPin aria-hidden="true" size={14} /> {company.location}
              </p>
              <div className="employer-card-footer">
                <Link
                  to={`/firmy/${company.slug}`}
                  aria-label={`Otwarte rekrutacje — ${company.name}`}
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" }),
                    "employer-card-cta",
                  )}
                >
                  Otwarte rekrutacje <ArrowUpRight aria-hidden="true" size={16} />
                </Link>
                <span className="employer-card-industry">{profile.industry}</span>
              </div>
            </div>
          </article>
        ))}
      </OfferCarousel>
      <p className="top-employers-note">
        Przykładowe profile pracodawców w wersji demonstracyjnej.
      </p>
    </div>
  );
}
