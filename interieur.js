document.addEventListener("DOMContentLoaded", function () {
    const toggle = document.querySelector(".interior-nav-toggle");
    const navigation = document.querySelector(".parcours-nav");

    if (!toggle || !navigation) {
        return;
    }

    function setMenuOpen(isOpen) {
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute(
            "aria-label",
            isOpen ? "Fermer le menu" : "Ouvrir le menu"
        );
        navigation.classList.toggle("is-open", isOpen);
    }

    toggle.addEventListener("click", function () {
        setMenuOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    navigation.addEventListener("click", function (event) {
        if (event.target.closest("a")) {
            setMenuOpen(false);
        }
    });

    document.addEventListener("keydown", function (event) {
        if (
            event.key === "Escape" &&
            toggle.getAttribute("aria-expanded") === "true"
        ) {
            setMenuOpen(false);
            toggle.focus();
        }
    });
});
