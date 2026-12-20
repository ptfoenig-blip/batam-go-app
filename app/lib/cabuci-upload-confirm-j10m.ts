// One write attempt per admission. A lost response is not proof of a failed write.
export async function confirmCabuciUpload(
  write: () => Promise<Response>,
  matches: () => Promise<boolean>
): Promise<boolean> {
  let uncertain = false;
  try {
    const response = await write();
    uncertain = !response.ok;
    await response.body?.cancel();
  } catch {
    uncertain = true;
  }
  if (await matches()) return true;
  if (!uncertain) return false;
  // Allow a late commit to become visible. Only retry the read.
  await new Promise<void>(resolve => setTimeout(resolve, 350));
  return matches();
}
