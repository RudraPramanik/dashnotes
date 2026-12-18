const Module = require("module");
const path = require("path");

const compiledRoot = path.join(__dirname, "..", "tmp-check");
const original = Module._resolveFilename;
Module._resolveFilename = function resolveAlias(request, parent, isMain, options) {
  if (typeof request === "string" && request.startsWith("@/")) {
    request = path.join(compiledRoot, request.slice(2));
  }
  return original.call(this, request, parent, isMain, options);
};

require(path.join(compiledRoot, "scripts", "check-stream-parts.js"));
