// Named export on purpose: lazy() wants { default }, so the caller must map it.

export function SettingsPanel() {
  return (
    <div>
      <h3>Settings (lazy chunk, named export)</h3>
      <p>
        This module exports <code>SettingsPanel</code>, not a default. React.lazy
        needs a default export, so the import is mapped:
      </p>
      <pre>{`lazy(() => import("../features/heavy-settings.jsx")
  .then((module) => ({ default: module.SettingsPanel })))`}</pre>
    </div>
  );
}
