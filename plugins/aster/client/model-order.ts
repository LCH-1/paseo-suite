const families = ["mythos", "fable", "opus", "sonnet", "haiku"];
const retiredCodexModels = new Set([
  "gpt-6.1-sol",
  "gpt-6.1-terra",
  "gpt-6-astra",
  "gpt-6-sol",
  "gpt-6-luna",
  "gpt-5.6-sol",
  "gpt-5.6-terra",
  "gpt-5.6-luna",
]);

function claudeRelease(id: string) {
  const match = id.match(
    /^claude-(mythos|fable|opus|sonnet|haiku)-(\d+)(?:[-.](\d{1,2}))?(?:-\d{8})?(?:\[1m\])?$/i,
  );
  return match
    ? {
        family: match[1].toLowerCase(),
        version: Number(match[2]) * 100 + Number(match[3] ?? 0),
      }
    : undefined;
}

/** Interleave each family's releases, keeping context variants in the same round. */
export function orderClaudeModels<T>(
  rows: T[],
  modelId: (row: T) => string,
): T[] {
  const entries = rows.map((row, index) => {
    const release = claudeRelease(modelId(row));
    return {
      row,
      index,
      family: release?.family,
      version: release?.version ?? null,
    };
  });
  const releases = new Map(
    families.map((family) => [
      family,
      [
        ...new Set(
          entries
            .filter((entry) => entry.family === family)
            .map((entry) => entry.version!),
        ),
      ].sort((a, b) => b - a),
    ]),
  );
  const round = (entry: (typeof entries)[number]) =>
    entry.family
      ? releases.get(entry.family)!.indexOf(entry.version!)
      : Infinity;
  const sorted = [...entries].sort(
    (a, b) =>
      round(a) - round(b) ||
      families.indexOf(a.family!) - families.indexOf(b.family!) ||
      a.index - b.index,
  );
  return sorted.every((entry, index) => entry.index === index)
    ? rows
    : sorted.map((entry) => entry.row);
}

export function selectableModels<T>(
  provider: string,
  original: T[],
  modelId: (row: T) => string,
): T[] {
  let rows = original;
  if (provider === "codex") {
    const hasAstra63 = original.some((row) => modelId(row) === "gpt-6.3-astra");
    rows = original.filter((row) => {
      const id = modelId(row);
      return (
        !retiredCodexModels.has(id) && !(hasAstra63 && id === "gpt-6.2-astra")
      );
    });
  } else if (provider === "claude") {
    const latest = new Map<string, number>();
    for (const row of original) {
      const release = claudeRelease(modelId(row));
      if (release)
        latest.set(
          release.family,
          Math.max(latest.get(release.family) ?? 0, release.version),
        );
    }
    rows = orderClaudeModels(
      original.filter((row) => {
        const release = claudeRelease(modelId(row));
        return !release || release.version === latest.get(release.family);
      }),
      modelId,
    );
  }
  return rows.length === original.length &&
    rows.every((row, i) => row === original[i])
    ? original
    : rows;
}

export function orderProviderModels<
  T extends {
    id: string;
    modelSelection: { kind: string; rows?: { modelId: string }[] };
  },
>(providers: T[]): T[] {
  let changed = false;
  const result = providers.map((provider) => {
    if (
      provider.modelSelection.kind !== "models" ||
      !provider.modelSelection.rows
    )
      return provider;
    const rows = selectableModels(
      provider.id,
      provider.modelSelection.rows,
      (row) => row.modelId,
    );
    if (rows === provider.modelSelection.rows) return provider;
    changed = true;
    return {
      ...provider,
      modelSelection: { ...provider.modelSelection, rows },
    };
  });
  return changed ? result : providers;
}
