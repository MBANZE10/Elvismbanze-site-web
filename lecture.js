document.addEventListener("DOMContentLoaded", function () {
    const title = document.getElementById("article-title");
    const body = document.getElementById("article-body");
    const cover = document.getElementById("article-cover");
    const meta = document.getElementById("article-meta");
    const description = document.getElementById("article-description");
    const notFound = document.getElementById("article-not-found");
    const content = document.getElementById("article-content");
    const id = new URLSearchParams(window.location.search).get("id");

    if (!id) {
        notFound.hidden = false;
        content.hidden = true;
        return;
    }

    fetch("publications.json")
        .then(function (response) {
            if (!response.ok) {
                throw new Error("Chargement du catalogue impossible.");
            }
            return response.json();
        })
        .then(function (items) {
            const article = items.find(function (item) {
                return (
                    item.id === id &&
                    item.type === "article" &&
                    item.status === "published"
                );
            });

            if (!article || !Array.isArray(article.body)) {
                notFound.hidden = false;
                content.hidden = true;
                return;
            }

            document.title = article.title + " | Elvis MBANZE";
            title.textContent = article.title;
            description.textContent = article.description;
            cover.src = article.cover;
            cover.alt = article.title;
            meta.textContent = article.date
                ? new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" }).format(
                      new Date(article.date + "T00:00:00")
                  )
                : "Date de publication non renseignée";
            article.body.forEach(function (paragraph) {
                const element = document.createElement("p");
                element.textContent = paragraph;
                body.appendChild(element);
            });
        })
        .catch(function () {
            notFound.textContent =
                "Les publications sont momentanément indisponibles.";
            notFound.hidden = false;
            content.hidden = true;
        });
});
