import type { Job } from "./types";
import { contractLabels } from "./presentation";

/** Amount and agreement basis are distinct facts, shared by cards and offer conditions. */
export function SalaryFact({ job }: { job: Job }) {
  const amount = [job.salaryMin, job.salaryMax]
    .filter((x): x is number => x !== undefined)
    .map((x) => new Intl.NumberFormat("pl-PL").format(x))
    .join("–");
  return (
    <div className="pp-salary-fact">
      {amount ? (
        <>
          <span className="pp-salary-tag">
            {amount} {job.salaryCurrency === "EUR" ? "EUR" : "zł"}
          </span>
          <p className="pp-salary-description">
            {contractLabels[job.contract]} ·{" "}
            {job.salaryKind === "net"
              ? "netto" + (job.contract === "b2b" ? " + VAT" : "")
              : "brutto"}{" "}
            / {job.salaryPeriod === "year" ? "rok" : "mies."}
          </p>
        </>
      ) : (
        <span className="pp-salary-missing">Nie podano wynagrodzenia</span>
      )}
    </div>
  );
}
