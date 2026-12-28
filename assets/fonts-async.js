(function () {
  var link = document.getElementById("google-fonts");
  if (!link) return;
  var activate = function () {
    link.media = "all";
  };
  if (link.sheet) {
    activate();
    return;
  }
  link.addEventListener("load", activate);
})();
