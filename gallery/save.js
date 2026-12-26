/** Offer a file made on the page. Uses the host's save dialog inside a Claude artifact, and a plain download anywhere else. Resolves to 'saved' or a short reason. */
const host = globalThis.claude?.use ? globalThis.claude.use('downloads').catch(() => null) : null;
export async function save(filename, data, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type }),
    d = await host;
  if (d) {
    try {
      await d.save({ filename, data: blob });
      return 'saved';
    } catch (e) {
      return e?.code === 'declined'
        ? 'cancelled'
        : e?.code === 'rate_limited'
          ? 'wait a moment and try again'
          : 'saving is not available here';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'saved';
}
