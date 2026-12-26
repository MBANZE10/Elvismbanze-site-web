document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("contact-form");
    if (!form) {
        return;
    }

    const submitButton = form.querySelector('button[type="submit"]');
    const status = document.getElementById("contact-status");
    const endpoint = form.dataset.endpoint.trim();

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        status.textContent = "";
        status.removeAttribute("data-state");

        if (!form.reportValidity()) {
            return;
        }

        if (form.elements.company.value.trim()) {
            status.textContent = "Le message n’a pas pu être envoyé.";
            status.dataset.state = "error";
            return;
        }

        submitButton.disabled = true;
        status.textContent = "Envoi du message…";

        fetch(endpoint, {
            method: "POST",
            body: new FormData(form),
            headers: { Accept: "application/json" }
        })
            .then(function (response) {
                if (!response.ok) {
                    throw new Error("Le service a refusé le message.");
                }
                return response.json();
            })
            .then(function (result) {
                if (result.ok === false) {
                    throw new Error("Le service n’a pas confirmé l’envoi.");
                }
                form.reset();
                status.textContent =
                    "Votre message a été transmis au service de contact.";
                status.dataset.state = "success";
            })
            .catch(function () {
                status.textContent =
                    "L’envoi a échoué. Vérifiez votre connexion ou réessayez plus tard.";
                status.dataset.state = "error";
            })
            .finally(function () {
                submitButton.disabled = false;
            });
    });
});
