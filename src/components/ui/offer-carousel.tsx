import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface OfferCarouselProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Native scrolling keeps touch, trackpad and focus navigation available without autoplay. */
export function OfferCarousel({ title, description, children }: OfferCarouselProps) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState({ start: true, end: true });

  useEffect(() => {
    const element = viewport.current;
    if (!element) return;
    const measure = () => {
      const start = element.scrollLeft <= 1;
      const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
      setBounds((previous) =>
        previous.start === start && previous.end === end ? previous : { start, end },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of element.children) observer.observe(child);
    element.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [children]);

  function scroll(direction: -1 | 1) {
    const element = viewport.current;
    if (!element) return;
    const card = element.firstElementChild as HTMLElement | null;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
    element.scrollBy({
      left: direction * ((card?.offsetWidth ?? element.clientWidth) + gap),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      scroll(event.key === "ArrowLeft" ? -1 : 1);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      event.currentTarget.scrollTo({
        left: event.key === "Home" ? 0 : event.currentTarget.scrollWidth,
        behavior: "instant",
      });
    }
  }

  return (
    <section className="offer-carousel" aria-labelledby={`${id}-title`}>
      <div className="offer-carousel-heading">
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          <p id={`${id}-description`}>{description}</p>
        </div>
        <div className="offer-carousel-controls" role="group" aria-label="Przewijanie pracodawców">
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Poprzedni pracodawcy"
            aria-controls={`${id}-viewport`}
            disabled={bounds.start}
            onClick={() => scroll(-1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            aria-label="Następni pracodawcy"
            aria-controls={`${id}-viewport`}
            disabled={bounds.end}
            onClick={() => scroll(1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div
        ref={viewport}
        id={`${id}-viewport`}
        className="offer-carousel-viewport"
        role="group"
        aria-label={title}
        aria-describedby={`${id}-description`}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        {children}
      </div>
    </section>
  );
}
