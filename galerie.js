document.addEventListener("DOMContentLoaded", function () {
    const thumbnails = Array.from(
        document.querySelectorAll(".parcours-gallery-open")
    );
    const dialog = document.getElementById("gallery-viewer");
    const largeImage = document.getElementById("gallery-image");
    const caption = document.getElementById("gallery-caption");
    const closeButton = document.getElementById("gallery-close");
    const previousButton = document.getElementById("gallery-previous");
    const nextButton = document.getElementById("gallery-next");

    let activeIndex = 0;
    let lastTrigger = null;

    function showImage(index) {
        activeIndex = (index + thumbnails.length) % thumbnails.length;
        const thumbnailButton = thumbnails[activeIndex];
        const thumbnail = thumbnailButton.querySelector("img");

        largeImage.src = thumbnailButton.dataset.image;
        largeImage.alt = thumbnail.alt;
        caption.textContent = thumbnailButton.dataset.caption;
    }

    thumbnails.forEach(function (button, index) {
        button.addEventListener("click", function () {
            lastTrigger = button;
            showImage(index);
            dialog.showModal();
            closeButton.focus();
        });
    });

    previousButton.addEventListener("click", function () {
        showImage(activeIndex - 1);
    });

    nextButton.addEventListener("click", function () {
        showImage(activeIndex + 1);
    });

    dialog.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            event.preventDefault();
            dialog.close();
        } else if (event.key === "ArrowLeft") {
            event.preventDefault();
            showImage(activeIndex - 1);
        } else if (event.key === "ArrowRight") {
            event.preventDefault();
            showImage(activeIndex + 1);
        }
    });

    closeButton.addEventListener("click", function () {
        dialog.close();
    });

    dialog.addEventListener("close", function () {
        largeImage.removeAttribute("src");
        if (lastTrigger) {
            lastTrigger.focus();
        }
    });
});
