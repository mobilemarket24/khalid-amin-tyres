import { estimateBottles } from "./oilPacking";

const tool = document.querySelector<HTMLElement>("[data-guide-tool]");
if (tool) {
  const ar = tool.closest("[lang]")?.getAttribute("lang") === "ar";
  const link = tool.querySelector<HTMLAnchorElement>("[data-guide-wa]")!;
  const destination = new URL(link.href);
  const litres = tool.querySelector<HTMLInputElement>("[data-litres]");
  const bottle = tool.querySelector<HTMLSelectElement>("[data-bottle]");
  const estimate = tool.querySelector<HTMLOutputElement>("output");
  const update = () => {
    const lines = [tool.dataset.msg!];
    if (litres && bottle && estimate) {
      const price = Number(bottle.selectedOptions[0].dataset.price);
      const pack = Number(bottle.selectedOptions[0].dataset.volume);
      const packLabel = ar ? (pack === 1 ? "١ لتر" : "٤ لترات") : pack + " L";
      const calc = estimateBottles(litres.value, price, pack);
      lines.push(bottle.selectedOptions[0].textContent!);
      estimate.hidden = !litres.value.trim();
      litres.setAttribute("aria-invalid", String(!estimate.hidden && !calc));
      if (calc) {
        const total = ar
          ? calc.count +
            " × " +
            packLabel +
            " · " +
            calc.amount +
            " درهم للزيت فقط"
          : calc.count +
            " × " +
            packLabel +
            " · AED " +
            calc.amount +
            " for oil only";
        estimate.textContent =
          total +
          "\n" +
          (ar ? "المتبقي " + calc.spare + " لتر" : calc.spare + " L left over");
        lines.push(
          (ar ? "الكمية المطلوبة " : "Oil required ") + calc.litres + " L",
          total,
        );
      } else {
        estimate.textContent = estimate.hidden
          ? ""
          : ar
            ? "أدخل كمية أكبر من صفر وحتى ٣٠ لتراً، بحد أقصى ٣ منازل عشرية."
            : "Enter a quantity above 0 and up to 30 L, with up to three decimal places.";
      }
    } else {
      for (const select of tool.querySelectorAll("select")) {
        if (select.value) lines.push(select.value);
      }
    }
    destination.searchParams.set("text", lines.join("\n"));
    link.href = destination.href;
  };
  tool.addEventListener("input", update);
  tool.addEventListener("change", update);
  // Keep the exact formulation and volume when arriving from its product page.
  const applyProductLink = () => {
    const slug = window.location.hash.slice(1);
    if (
      bottle &&
      slug &&
      Array.from(bottle.options).some((o) => o.value === slug)
    )
      bottle.value = slug;
    update();
  };
  window.addEventListener("hashchange", applyProductLink);
  applyProductLink();
}
