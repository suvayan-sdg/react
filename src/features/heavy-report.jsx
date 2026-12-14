// A feature that is NOT in the main bundle: only lazy() loads this file.
// Vite gives it its own chunk, so the first screen stays small.

export default function HeavyReport() {
  const rows = Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    label: `metric ${index + 1}`,
    value: (index * 37) % 100,
  }));

  return (
    <div>
      <h3>Heavy report (lazy chunk)</h3>
      <table border="1">
        <thead>
          <tr>
            <th>metric</th>
            <th>value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.label}</td>
              <td>{row.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Open the Network panel and reload: this file arrives only when a
        component asks for it.
      </p>
    </div>
  );
}
