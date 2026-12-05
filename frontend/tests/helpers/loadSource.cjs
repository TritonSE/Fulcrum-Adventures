const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");

const ts = require("typescript");

// Run the saved TS/TSX with only native/network boundaries replaced by test adapters.
exports.loadSource = function loadSource(relativePath, stubs = {}) {
  const filename = path.resolve(__dirname, "../..", relativePath);
  const loaded = new Module(filename, module);
  loaded.filename = filename;
  loaded.paths = Module._nodeModulePaths(path.dirname(filename));
  const realRequire = loaded.require.bind(loaded);
  loaded.require = (id) => (Object.hasOwn(stubs, id) ? stubs[id] : realRequire(id));
  const compiled = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    fileName: filename,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });
  loaded._compile(compiled.outputText, filename);
  return loaded.exports;
};
