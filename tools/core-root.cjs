const path = require("node:path");

// Packaging and browser verification must use dependencies from the same checkout.
module.exports = function resolveCoreRoot(override) {
  if (override === "") throw new Error("--core requires a directory");
  return path.resolve(
    override ||
      process.env.PASEO_CORE_ROOT ||
      process.env.PASEO_CORE_DIR ||
      path.join(__dirname, "../../paseo-core"),
  );
};
