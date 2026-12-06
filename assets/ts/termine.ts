class Upcoming {
  private static readonly eventSelector = "[data-until]";

  public static initialize(): void {
    const now = new Date();
    document.querySelectorAll<HTMLElement>("[data-upcoming]").forEach((list) => Upcoming.apply(list, now));
  }

  private static isUpcoming(until: Date, now: Date, cutoffDays: number): boolean {
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - cutoffDays);
    return until >= cutoff;
  }

  private static apply(list: HTMLElement, now: Date): void {
    const cutoffDays = Upcoming.number(list, "cutoffDays");
    const events = Array.from(list.querySelectorAll<HTMLElement>(Upcoming.eventSelector));
    const upcoming = events.filter((event) => Upcoming.isUpcoming(Upcoming.until(event), now, cutoffDays));

    const limit = list.dataset.limit === undefined ? upcoming.length : Upcoming.number(list, "limit");
    const shown = new Set(upcoming.slice(0, limit));
    events.forEach((event) => {
      event.hidden = !shown.has(event);
    });

    list.querySelectorAll<HTMLElement>("[data-upcoming-group]").forEach((group) => {
      group.hidden = !Array.from(group.querySelectorAll<HTMLElement>(Upcoming.eventSelector)).some(
        (event) => !event.hidden,
      );
    });
  }

  private static until(event: HTMLElement): Date {
    const until = new Date(event.dataset.until ?? "");
    if (Number.isNaN(until.getTime())) {
      throw new Error(`Invalid data-until: ${event.dataset.until}`);
    }
    return until;
  }

  private static number(list: HTMLElement, key: "cutoffDays" | "limit"): number {
    const value = Number.parseInt(list.dataset[key] ?? "", 10);
    if (Number.isNaN(value)) {
      throw new Error(`Invalid data-${key}: ${list.dataset[key]}`);
    }
    return value;
  }
}

document.addEventListener("DOMContentLoaded", () => Upcoming.initialize());
