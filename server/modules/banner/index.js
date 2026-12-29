// The shop (shop.osmc.tv) shows a copy of the banner. When the banner, the
// post "banner", is published, edited or taken down, this asks GitHub to copy
// it again: the workflow sync-banner.yml in osmc/osmc-shopify-theme.
//
// The GitHub token is in a file outside this repository. It's read each time,
// so a new one needs no restart. Without it nothing happens here, and the shop
// still gets its daily copy.

var fs = require("fs");
var path = require("path");
var request = require("request");
var ghostPath = path.join(__dirname, "../../../node_modules/ghost/");
var events = require(ghostPath + "core/server/events");

var tokenFile = "/root/.shop-banner-token";
var url = "https://api.github.com/repos/osmc/osmc-shopify-theme/actions/workflows/sync-banner.yml/dispatches";
var seconds = 30; // several saves in a row make one copy
var timer;

var copy = function() {
  fs.readFile(tokenFile, "utf8", function(err, token) {
    if (err) {
      console.log("Shop banner: no token, so the shop waits for its daily copy");
      return;
    }
    request({
      method: "POST",
      url: url,
      headers: {
        "Accept": "application/vnd.github+json",
        "Authorization": "Bearer " + token.trim(),
        "User-Agent": "osmc.tv"
      },
      json: { ref: "main" }
    }, function(error, response) {
      if (error || response.statusCode >= 300) {
        console.log("Shop banner: GitHub didn't start the copy: " + (error || response.statusCode));
      } else {
        console.log("Shop banner: copy started");
      }
    });
  });
};

var changed = function(post) {
  if (post.get("slug") !== "banner") return;
  clearTimeout(timer);
  timer = setTimeout(copy, seconds * 1000);
};

// Only in production
var env = require("../../helpers/config").env;
if (env == "production") {
  ["post", "page"].forEach(function(type) {
    events.on(type + ".published", changed);
    events.on(type + ".published.edited", changed);
    events.on(type + ".unpublished", changed);
  });
}
