class YearArchive {
  private static containsAll(array: string[], find: string[]): boolean {
    return find.every((v) => array.includes(v));
  }

  private static text(el: Element): string {
    return el.textContent?.trim() ?? "";
  }

  private readonly filters: string[] = [];

  public initialize(): void {
    this.initializeTabs();

    document.querySelectorAll<HTMLButtonElement>(".keyword").forEach((el) => {
      el.addEventListener("click", () => this.toggleFilter(YearArchive.text(el)));
    });

    document.querySelector<HTMLButtonElement>(".filter-reset")?.addEventListener("click", () => {
      this.filters.splice(0, this.filters.length);
      this.updateFilter();
    });
  }

  private initializeTabs(): void {
    YearArchive.showHash();
    window.addEventListener("hashchange", () => YearArchive.showHash());

    document.querySelectorAll<HTMLElement>(".tab").forEach((tab) => {
      tab.addEventListener("click", (e) => {
        const tabId = (e.target as HTMLElement).dataset.tab;
        if (tabId) {
          YearArchive.setActive(tabId);
        }
        e.preventDefault();
        e.stopPropagation();
      });
    });

    document.querySelectorAll<HTMLElement>(".tab-dropdown").forEach((dropdown) => {
      dropdown.addEventListener("click", (e) => {
        (e.currentTarget as HTMLElement).classList.toggle("open");
      });
    });

    document.querySelectorAll<HTMLElement>(".tab-dropdown-menu .tab").forEach((tab) => {
      tab.addEventListener("click", (e) => {
        (e.target as HTMLElement).closest(".tab-dropdown")?.classList.remove("open");
      });
    });
  }

  private static showHash(): void {
    const id = decodeURIComponent(window.location.hash.substring(1));
    if (id.length === 0) {
      return;
    }
    const target = document.getElementById(id);
    const pane = target?.closest<HTMLElement>(".tab-pane");
    if (!target || !pane) {
      return;
    }
    YearArchive.setActive(pane.id);
    if (target !== pane) {
      target.scrollIntoView();
    }
  }

  private static setActive(id: string): void {
    document.querySelectorAll(".tab-pane").forEach((el) => el.classList.remove("active"));
    document.querySelectorAll(".tab").forEach((el) => el.classList.remove("active"));

    document.querySelector(`.tab-${CSS.escape(id)}`)?.classList.add("active");
    document.getElementById(id)?.classList.add("active");
  }

  private toggleFilter(filter: string): void {
    const index = this.filters.indexOf(filter);
    if (index === -1) {
      this.filters.push(filter);
    } else {
      this.filters.splice(index, 1);
    }
    this.updateFilter();
  }

  private updateFilter(): void {
    const tabs = document.querySelector<HTMLElement>(".tabs");
    const tabPanes = document.querySelectorAll<HTMLElement>(".tab-content .tab-pane");
    const entries = document.querySelectorAll<HTMLElement>(".tab-content .entry");
    const active = this.filters.length > 0;

    document.querySelectorAll<HTMLButtonElement>(".keyword").forEach((el) => {
      const selected = this.filters.includes(YearArchive.text(el));
      el.classList.toggle("active", selected);
      el.setAttribute("aria-pressed", String(selected));
    });

    const status = document.querySelector<HTMLElement>(".filter-status");
    if (status) {
      status.hidden = !active;
      const label = status.querySelector<HTMLElement>(".filter-active");
      if (label) {
        label.textContent = this.filters.join(", ");
      }
    }

    if (tabs) {
      tabs.style.display = active ? "none" : "";
    }
    tabPanes.forEach((pane) => {
      pane.style.display = active ? "block" : "";
    });
    entries.forEach((entry) => {
      const keywords = Array.from(entry.querySelectorAll(".keyword")).map(YearArchive.text);
      entry.hidden = active && !YearArchive.containsAll(keywords, this.filters);
    });
  }
}

document.addEventListener("DOMContentLoaded", () => new YearArchive().initialize());
