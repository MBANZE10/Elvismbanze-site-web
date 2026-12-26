document.addEventListener("DOMContentLoaded", function () {
    const grid = document.getElementById("library-grid");
    if (!grid) {
        return;
    }

    const searchInput = document.getElementById("library-search");
    const filters = Array.from(document.querySelectorAll("[data-filter-type]"));
    const results = document.getElementById("library-results");
    const emptyMessage = document.getElementById("library-empty");
    const errorMessage = document.getElementById("library-error");
    const previewDialog = document.getElementById("resource-preview");
    const previewTitle = document.getElementById("resource-preview-title");
    const previewContent = document.getElementById("resource-preview-content");
    const closeButton = document.getElementById("resource-preview-close");
    let resources = [];
    const requestedFilter = new URLSearchParams(window.location.search).get(
        "type"
    );
    let activeFilter = ["article", "document", "image"].includes(requestedFilter)
        ? requestedFilter
        : "all";
    let lastTrigger = null;

    filters.forEach(function (button) {
        button.setAttribute(
            "aria-pressed",
            String(button.dataset.filterType === activeFilter)
        );
    });

    function normalizeText(value) {
        return value
            .toLocaleLowerCase("fr")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "");
    }

    function openPreview(resource, trigger) {
        lastTrigger = trigger;
        previewTitle.textContent = resource.title;
        previewContent.replaceChildren();

        if (resource.type === "image") {
            const stage = document.createElement("div");
            stage.className = "parcours-dialog-image-stage";
            const image = document.createElement("img");
            image.src = resource.file;
            image.alt = resource.title;
            stage.appendChild(image);
            previewContent.appendChild(stage);
        } else if (resource.format === "pdf") {
            const frame = document.createElement("iframe");
            frame.title = "Aperçu de " + resource.title;
            frame.src = resource.file;
            previewContent.appendChild(frame);
            const fallback = document.createElement("p");
            fallback.className = "parcours-dialog-message";
            fallback.textContent = "Si le document ne s’affiche pas, utilisez le lien de téléchargement de la fiche.";
            previewContent.appendChild(fallback);
        } else {
            const message = document.createElement("p");
            message.className = "parcours-dialog-message";
            message.textContent =
                "L’aperçu de ce format n’est pas pris en charge par les navigateurs. Le fichier peut être téléchargé depuis sa fiche.";
            previewContent.appendChild(message);
        }

        previewDialog.showModal();
        closeButton.focus();
    }

    function createResourceCard(resource) {
        const card = document.createElement("article");
        card.className = "parcours-resource-card";
        card.dataset.type = resource.type;
        card.dataset.search = normalizeText(
            [resource.title, resource.description, resource.type, resource.format]
                .filter(Boolean)
                .join(" ")
        );

        const cover = document.createElement("img");
        cover.className = "parcours-resource-cover";
        cover.src = resource.cover;
        cover.alt = "";
        cover.loading = "lazy";
        card.appendChild(cover);

        const body = document.createElement("div");
        body.className = "parcours-resource-body";
        const category = document.createElement("p");
        category.className = "parcours-resource-type";
        category.textContent =
            resource.type === "article"
                ? "Article"
                : resource.type === "image"
                  ? "Image"
                  : "Document";
        body.appendChild(category);

        const title = document.createElement("h3");
        title.textContent = resource.title;
        body.appendChild(title);

        const date = document.createElement("p");
        date.className = "parcours-resource-date";
        date.textContent = resource.date
            ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(
                  new Date(resource.date + "T00:00:00")
              )
            : "Date de publication non renseignée";
        body.appendChild(date);

        const description = document.createElement("p");
        description.textContent = resource.description;
        body.appendChild(description);

        const actions = document.createElement("div");
        actions.className = "parcours-resource-actions";
        if (resource.type === "article") {
            const preview = document.createElement("a");
            preview.href = "lecture.html?id=" + encodeURIComponent(resource.id);
            preview.textContent = "Aperçu";
            actions.appendChild(preview);
        } else {
            const preview = document.createElement("button");
            preview.type = "button";
            preview.className = "parcours-preview-button";
            preview.textContent = "Aperçu";
            preview.addEventListener("click", function () {
                openPreview(resource, preview);
            });
            actions.appendChild(preview);
        }

        if (resource.file) {
            const download = document.createElement("a");
            download.href = resource.file;
            download.download = "";
            download.textContent = "Télécharger";
            actions.appendChild(download);
        }

        body.appendChild(actions);
        card.appendChild(body);
        return card;
    }

    function render() {
        const query = normalizeText(searchInput.value.trim());
        const matching = resources.filter(function (resource) {
            const matchesType =
                activeFilter === "all" || resource.type === activeFilter;
            const searchable = normalizeText(
                [resource.title, resource.description, resource.type, resource.format]
                    .filter(Boolean)
                    .join(" ")
            );
            return (
                resource.status === "published" &&
                matchesType &&
                (!query || searchable.includes(query))
            );
        });

        grid.replaceChildren();
        matching.forEach(function (resource) {
            grid.appendChild(createResourceCard(resource));
        });
        results.textContent =
            matching.length === 1
                ? "1 publication affichée."
                : matching.length + " publications affichées.";
        emptyMessage.hidden = matching.length > 0;
    }

    searchInput.addEventListener("input", render);
    filters.forEach(function (button) {
        button.addEventListener("click", function () {
            activeFilter = button.dataset.filterType;
            filters.forEach(function (filter) {
                filter.setAttribute(
                    "aria-pressed",
                    String(filter === button)
                );
            });
            render();
        });
    });

    closeButton.addEventListener("click", function () {
        previewDialog.close();
    });
    previewDialog.addEventListener("close", function () {
        previewContent.replaceChildren();
        if (lastTrigger) {
            lastTrigger.focus();
        }
    });

    fetch("publications.json")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Chargement du catalogue impossible.");
            }
            return response.json();
        })
        .then(function (data) {
            if (!Array.isArray(data)) {
                throw new Error("Le catalogue de publications est invalide.");
            }
            resources = data;
            render();
        })
        .catch(function () {
            errorMessage.hidden = false;
            results.textContent = "Les publications n’ont pas pu être chargées.";
            emptyMessage.hidden = true;
        });
});
