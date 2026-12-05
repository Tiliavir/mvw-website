class Appointments {
  private static readonly eventSelector = "[itemtype='http://schema.org/Event']";

  public static initialize(): void {
    document.querySelectorAll<HTMLElement>("[data-cutoff-days]").forEach((list) => {
      const cutOffDate = Appointments.addDays(new Date(), -Appointments.cutoffDays(list));
      list.querySelectorAll<HTMLElement>(Appointments.eventSelector).forEach((event) => {
        const end = event.querySelector('meta[itemprop="endDate"]')?.getAttribute("content");
        if (!end) {
          throw new Error("Termin without endDate");
        }
        if (new Date(end) < cutOffDate) {
          event.hidden = true;
        }
      });

      const limit = list.dataset.limit;
      if (limit !== undefined) {
        const upcoming = Array.from(list.querySelectorAll<HTMLElement>(Appointments.eventSelector)).filter(
          (event) => !event.hidden,
        );
        upcoming.slice(Number.parseInt(limit, 10)).forEach((event) => {
          event.hidden = true;
        });
      }

      list.querySelectorAll<HTMLTableElement>("table").forEach((table) => {
        const hasUpcoming = Array.from(table.querySelectorAll<HTMLElement>(Appointments.eventSelector)).some(
          (event) => !event.hidden,
        );
        if (!hasUpcoming) {
          table.hidden = true;
          const heading = table.previousElementSibling as HTMLElement | null;
          if (heading?.tagName === "H2") {
            heading.hidden = true;
          }
        }
      });
    });
  }

  private static cutoffDays(list: HTMLElement): number {
    const days = Number.parseInt(list.dataset.cutoffDays ?? "", 10);
    if (Number.isNaN(days)) {
      throw new Error(`Invalid data-cutoff-days: ${list.dataset.cutoffDays}`);
    }
    return days;
  }

  private static addDays(date: Date, days: number): Date {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }
}

document.addEventListener("DOMContentLoaded", () => Appointments.initialize());
