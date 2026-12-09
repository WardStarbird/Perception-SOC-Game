function overlaps(a, b, gap = 8) {
  return a.x < b.x + b.width + gap && a.x + a.width + gap > b.x
    && a.y < b.y + b.height + gap && a.y + a.height + gap > b.y;
}

export function placeWorldLabel(anchor, size, viewport, occupied) {
  const margin = 12;
  const maxX = viewport.width - size.width - margin;
  const maxY = viewport.height - size.height - margin;
  const desired = { x: anchor.x - size.width / 2, y: anchor.y - size.height };
  if (maxX < margin || maxY < margin) return { ...desired, ...size, displaced: true, obscured: true };
  const clamp = (x, y) => ({
    x: Math.max(margin, Math.min(maxX, x)),
    y: Math.max(margin, Math.min(maxY, y)),
    ...size,
  });
  const candidates = [clamp(desired.x, desired.y)];
  for (const rect of occupied) {
    candidates.push(
      clamp(desired.x, rect.y + rect.height + 10),
      clamp(desired.x, rect.y - size.height - 10),
      clamp(rect.x + rect.width + 10, desired.y),
      clamp(rect.x - size.width - 10, desired.y),
    );
  }
  for (let x = margin; x <= maxX; x += size.width + 12) {
    for (let y = margin; y <= maxY; y += size.height + 12) candidates.push(clamp(x, y));
  }
  candidates.sort((a, b) => Math.hypot(a.x - desired.x, a.y - desired.y) - Math.hypot(b.x - desired.x, b.y - desired.y));
  const result = candidates.find((candidate) => occupied.every((rect) => !overlaps(candidate, rect)));
  if (!result) return { ...candidates[0], displaced: true, obscured: true };
  return { ...result, displaced: Math.abs(result.x - desired.x) > 1 || Math.abs(result.y - desired.y) > 1, obscured: false };
}
