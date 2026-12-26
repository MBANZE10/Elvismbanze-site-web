document.addEventListener("DOMContentLoaded", function () {
    const searchInput = document.getElementById("library-search");
    const categorySelect = document.getElementById("library-category");
    const formatSelect = document.getElementById("library-format");
    const resourceCards = Array.from(document.querySelectorAll(".parcours-resource-card"));
    const resultsMessage = document.getElementById("library-results");
    const emptyMessage = document.getElementById("library-empty");
    const previewDialog = document.getElementById("pdf-preview");
    const previewFrame = document.getElementById("pdf-preview-frame");
    const previewTitle = document.getElementById("pdf-preview-title");
    const previewLink = document.getElementById("pdf-preview-link");
    const closePreviewButton = document.getElementById("close-pdf-preview");

    function normalizeText(value) {
        return value
            .toLocaleLowerCase("fr")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function updateLibrary() {
        const query = normalizeText(searchInput.value.trim());
        const activeCategory = categorySelect.value;
        const activeFormat = formatSelect.value;
        let visibleCount = 0;

        resourceCards.forEach(function (card) {
            const matchesCategory =
                activeCategory === "toutes" ||
                card.dataset.category === activeCategory;
            const matchesFormat =
                activeFormat === "tous" ||
                card.dataset.format === activeFormat;
            const searchableText = normalizeText(
                card.dataset.search + " " + card.textContent
            );
            const matchesSearch = !query || searchableText.includes(query);
            const isVisible =
                matchesCategory && matchesFormat && matchesSearch;

            card.hidden = !isVisible;
            if (isVisible) {
                visibleCount += 1;
            }
        });

        resultsMessage.textContent =
            visibleCount === 1
                ? "1 document affiché."
                : visibleCount + " documents affichés.";
        emptyMessage.hidden = visibleCount > 0;
    }

    searchInput.addEventListener("input", updateLibrary);
    categorySelect.addEventListener("change", updateLibrary);
    formatSelect.addEventListener("change", updateLibrary);

    document.querySelectorAll(".parcours-preview-button").forEach(function (button) {
        button.addEventListener("click", function () {
            const pdfPath = button.dataset.previewHref;
            const title = button.dataset.previewTitle;

            previewTitle.textContent = title;
            previewFrame.src = pdfPath;
            previewLink.href = pdfPath;
            previewDialog.showModal();
            closePreviewButton.focus();
        });
    });

    closePreviewButton.addEventListener("click", function () {
        previewDialog.close();
    });

    previewDialog.addEventListener("close", function () {
        previewFrame.src = "about:blank";
    });

    updateLibrary();
});
