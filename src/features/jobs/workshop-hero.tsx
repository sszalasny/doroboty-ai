import type { FormEvent } from "react";
import { Link } from "react-router";
import { MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

type WorkshopHeroProps = {
  query?: string;
  location?: string;
  locations: string[];
  suggestions?: string[];
  minimal?: boolean;
  onSearch: (event: FormEvent<HTMLFormElement>) => void;
};

export function WorkshopHero({
  query = "",
  location = "",
  locations,
  suggestions = [],
  minimal = false,
  onSearch,
}: WorkshopHeroProps) {
  return (
    <div className="sw-hero">
      <div className="pp-intro-copy sw-hero-copy">
        {!minimal && <p className="sw-eyebrow">Build · Apply · Lead</p>}
        <h1>
          Praca z AI to więcej
          <br />
          niż <span>kod.</span>
        </h1>
        <p className="sw-hero-description">
          Tworzysz rozwiązania, zmieniasz procesy czy prowadzisz zespół?
          <br className="sw-desktop-break" />
          Znajdź ofertę odpowiadającą temu, co chcesz robić.
        </p>
      </div>
      <form className="pp-search-form sw-search" key={`${query}:${location}`} onSubmit={onSearch}>
        <label className="pp-search-field">
          <Search className="pp-icon" aria-hidden="true" />
          <span className="sw-search-control">
            <span className="sw-field-label">Co chcesz robić?</span>
            <input
              name="query"
              aria-label="Szukaj ofert"
              maxLength={100}
              defaultValue={query}
              placeholder="Stanowisko, firma lub słowo kluczowe"
            />
          </span>
        </label>
        <label className="pp-location-field">
          <MapPin className="pp-icon" aria-hidden="true" />
          <span className="sw-search-control">
            <span className="sw-field-label">Gdzie?</span>
            <select name="location" aria-label="Lokalizacja" defaultValue={location}>
              <option value="">Cała Polska</option>
              {[...new Set([...locations, ...(location ? [location] : [])])].map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </span>
        </label>
        <Button type="submit" className="pp-search-submit">
          Szukaj
        </Button>
      </form>
      {!minimal && (
        <div className="sw-search-note">
          <span>Bezpłatny profil kandydata</span>
          <span>Prototyp · przykładowe dane</span>
        </div>
      )}
      {!minimal && suggestions.length > 0 && (
        <nav className="sw-suggestions" aria-label="Przykładowe wyszukiwania">
          {suggestions.map((title) => (
            <Link key={title} to={`/oferty?query=${encodeURIComponent(title)}`}>
              {title}
            </Link>
          ))}
        </nav>
      )}
      {!minimal && (
        <p className="sw-hero-footnote">Polskie i zagraniczne firmy rekrutujące w Polsce</p>
      )}
    </div>
  );
}
