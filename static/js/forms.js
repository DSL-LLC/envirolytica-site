// Submits the static site's forms to the third-party endpoint configured in site-config.js.
(function () {
  var endpoints = window.ENVIROLYTICA_FORMS || {};
  var messages = {
    contact: "Thanks! Your message was sent. We'll be in touch soon.",
    resources: "Thanks! You're on the list. We'll email you our free resources.",
  };

  document.querySelectorAll("form[data-form]").forEach(function (form) {
    var kind = form.getAttribute("data-form");
    var status = form.querySelector(".form-status");
    var button = form.querySelector("button[type=submit]");

    function say(text, ok) {
      if (!status) return;
      status.textContent = text;
      status.style.color = ok ? "var(--accent)" : "#ef4444";
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var url = endpoints[kind];
      if (!url) {
        say("This form isn't connected yet. Please check back soon.", false);
        return;
      }
      if (button) button.disabled = true;
      say("Sending...", true);
      fetch(url, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      })
        .then(function (response) {
          if (!response.ok) throw new Error("HTTP " + response.status);
          form.reset();
          say(messages[kind], true);
        })
        .catch(function () {
          say("Sorry, something went wrong. Please try again.", false);
        })
        .then(function () {
          if (button) button.disabled = false;
        });
    });
  });
})();
