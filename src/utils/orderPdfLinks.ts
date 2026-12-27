// A pro forma PDF belongs to one browser session. Create both links only
// when their file exists and assign the target before inserting either link.
export function showOrderPdf(actions: HTMLElement, pdf: Blob, reference: string) {
  const { downloadLabel, openLabel } = actions.dataset;
  if (!downloadLabel || !openLabel || !pdf.size) throw new Error("Missing PDF or labels");
  const download = actions.ownerDocument.createElement("a");
  download.dataset.orderDownload = "";
  download.className = "rounded-xl bg-amber-400 px-4 py-2 font-black text-slate-950";
  download.textContent = downloadLabel;
  download.download = reference + "-unpaid.pdf";
  const open = actions.ownerDocument.createElement("a");
  open.dataset.orderOpen = "";
  open.className = "text-sm font-semibold text-white underline";
  open.textContent = openLabel;
  open.target = "_blank";
  open.rel = "noopener noreferrer";
  const url = URL.createObjectURL(pdf);
  try {
    download.href = open.href = url;
    actions.replaceChildren(download, open);
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
  // Keep the file available when the page returns from the back/forward cache.
  const view = actions.ownerDocument.defaultView;
  function cleanup(event: PageTransitionEvent) {
    if (event.persisted) return;
    URL.revokeObjectURL(url);
    view?.removeEventListener("pagehide", cleanup);
  }
  view?.addEventListener("pagehide", cleanup);
}
