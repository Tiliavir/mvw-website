class App {
  public static initialize(): void {
    App.registerScroll();
    App.fixAnchors();
    App.registerPopUp();
  }

  private static registerScroll(): void {
    const nav = document.querySelector<HTMLElement>(".navigation");
    if (!nav) return;

    const onScroll = () => {
      if (window.scrollY > nav.offsetHeight * 2) {
        nav.classList.add("inverse");
      } else {
        nav.classList.remove("inverse");
      }
    };

    window.addEventListener("scroll", onScroll);
    window.addEventListener("load", onScroll);
    window.addEventListener("resize", onScroll);
  }

  private static fixAnchors(): void {
    const pathname = window.location.href.split("#")[0];
    const anchors = document.querySelectorAll<HTMLAnchorElement>("a[href^='#']");
    anchors.forEach((anchor) => {
      anchor.href = pathname + anchor.getAttribute("href");
    });
  }

  private static registerPopUp(): void {
    if (localStorage.getItem("mvw-popup") === "dont-show" || sessionStorage.getItem("mvw-popup") === "dont-show") {
      return;
    }

    const popup = document.querySelector<HTMLElement>(".mail-popup");
    if (!popup) {
      return;
    }

    const onScroll = () => {
      if (window.scrollY > 200) {
        popup.classList.add("visible");
      }
    };
    window.addEventListener("scroll", onScroll);
    window.addEventListener("load", onScroll);
    window.addEventListener("resize", onScroll);

    const closeBtn = popup.querySelector<HTMLElement>(".close");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        sessionStorage.setItem("mvw-popup", "dont-show");
        popup.remove();
      });
    }

    const dontShowBtn = popup.querySelector<HTMLElement>(".dont-show");
    if (dontShowBtn) {
      dontShowBtn.addEventListener("click", () => {
        localStorage.setItem("mvw-popup", "dont-show");
        popup.remove();
      });
    }
  }
}

document.addEventListener("DOMContentLoaded", () => App.initialize());
